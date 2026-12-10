import { uploadAPI } from '../../../api/services';
import { getUploadedObjectKey } from '../../../utils/uploadWithPresignedUrl';

export const formatMediaSize = (bytes = 0) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const isSizeInKb = (sizeOrBytes) => {
  if (sizeOrBytes == null || sizeOrBytes === '') return false;
  if (typeof sizeOrBytes === 'number') {
    return sizeOrBytes > 0 && sizeOrBytes < 1024 * 1024;
  }
  if (typeof sizeOrBytes === 'string') {
    const s = sizeOrBytes.trim().toLowerCase();
    if (s.endsWith('kb') || s.includes(' kb')) return true;
    if (s.endsWith('mb') || s.includes(' mb')) return false;
    const num = parseFloat(s);
    return !isNaN(num) && num > 0 && num < 1024 * 1024;
  }
  return false;
};

export const compressImageAsset = async (asset, quality, format = 'image/webp') => {
  const key = getUploadedObjectKey(asset);
  if (!key.startsWith('products/')) throw new Error('Could not identify this product image for compression');
  const response = await uploadAPI.getFileBlob(key);
  const original = response.data;
  const bitmap = await createImageBitmap(original);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  bitmap.close();
  const compressed = await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Image compression failed'))), format, quality);
  });
  const stem = (asset.name || 'product-image').replace(/\.[^.]+$/, '');
  const extension = format === 'image/jpeg' ? 'jpg' : 'webp';
  const file = new File([compressed], `${stem}.${extension}`, { type: format });
  file.originalSize = original.size;
  return file;
};

export const compressVideoAsset = async (asset, quality) => {
  if (!window.MediaRecorder || !HTMLVideoElement.prototype.captureStream) {
    throw new Error('Video compression is not supported by this browser');
  }
  const key = getUploadedObjectKey(asset);
  if (!key.startsWith('products/')) throw new Error('Could not identify this product video for compression');

  const sourceResponse = await uploadAPI.getFileBlob(key);
  const sourceBlob = sourceResponse.data;
  const sourceUrl = URL.createObjectURL(sourceBlob);

  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.style.position = 'fixed';
  video.style.top = '-9999px';
  video.style.left = '-9999px';
  video.style.opacity = '0';
  video.style.pointerEvents = 'none';
  document.body.appendChild(video);
  video.src = sourceUrl;

  try {
    await Promise.race([
      new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error('Could not load video metadata'));
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Video metadata timeout')), 8000)),
    ]);

    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('This browser cannot encode compressed video');

    const duration = Math.max(video.duration || 1, 1);
    const originalBitrate = (sourceBlob.size * 8) / duration;
    const recorder = new MediaRecorder(video.captureStream(), {
      mimeType,
      videoBitsPerSecond: Math.max(250_000, Math.min(originalBitrate, originalBitrate * quality)),
    });

    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data?.size) chunks.push(event.data);
    };
    const stopped = new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = () => reject(new Error('Video recording failed'));
    });

    recorder.start();
    try {
      video.playbackRate = 2.0;
      await video.play();
      const maxWaitMs = Math.min(Math.max((duration / 2) * 1000 + 3000, 6000), 20000);
      await Promise.race([
        new Promise((resolve) => {
          video.onended = resolve;
        }),
        new Promise((resolve) => setTimeout(resolve, maxWaitMs)),
      ]);
    } finally {
      if (recorder.state !== 'inactive') recorder.stop();
    }

    await stopped;
    video.pause();
    const blob = new Blob(chunks, { type: mimeType });
    if (!blob.size || blob.size >= sourceBlob.size) {
      throw new Error('Compressed video was not smaller than original');
    }
    const stem = (asset.name || 'product-video').replace(/\.[^.]+$/, '');
    return new File([blob], `${stem}.webm`, { type: mimeType });
  } finally {
    try {
      video.removeAttribute('src');
      video.load();
      if (video.parentNode) video.parentNode.removeChild(video);
    } catch {
      // ignore cleanup errors
    }
    URL.revokeObjectURL(sourceUrl);
  }
};

export const compressLocalVideoFile = async (file, qualityRatio = 0.75) => {
  if (typeof window === 'undefined' || !window.MediaRecorder || !HTMLVideoElement.prototype.captureStream) {
    return file;
  }
  const sourceUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.style.position = 'fixed';
  video.style.top = '-9999px';
  video.style.left = '-9999px';
  video.style.opacity = '0';
  video.style.pointerEvents = 'none';
  document.body.appendChild(video);
  video.src = sourceUrl;

  try {
    await Promise.race([
      new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error('Could not load video metadata'));
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Video metadata timeout')), 8000)),
    ]);

    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) return file;

    const duration = Math.max(video.duration || 1, 1);
    const originalBitrate = (file.size * 8) / duration;
    const recorder = new MediaRecorder(video.captureStream(), {
      mimeType,
      videoBitsPerSecond: Math.max(250_000, Math.min(originalBitrate, originalBitrate * qualityRatio)),
    });

    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data?.size) chunks.push(event.data);
    };

    const stopped = new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = () => reject(new Error('Video recording failed'));
    });

    recorder.start();
    try {
      video.playbackRate = 2.0;
      await video.play();
      const maxWaitMs = Math.min(Math.max((duration / 2) * 1000 + 3000, 6000), 20000);
      await Promise.race([
        new Promise((resolve) => {
          video.onended = resolve;
        }),
        new Promise((resolve) => setTimeout(resolve, maxWaitMs)),
      ]);
    } finally {
      if (recorder.state !== 'inactive') recorder.stop();
    }

    await stopped;
    video.pause();
    const blob = new Blob(chunks, { type: mimeType });
    if (!blob.size || blob.size >= file.size) {
      return file;
    }
    const stem = (file.name || 'product-video').replace(/\.[^.]+$/, '');
    const compressedFile = new File([blob], `${stem}.webm`, { type: mimeType });
    compressedFile.originalSize = file.size;
    compressedFile.compressedSize = blob.size;
    compressedFile.wasCompressed = true;
    compressedFile.savingsPercent = Math.max(0, Math.round((1 - blob.size / file.size) * 100));
    return compressedFile;
  } catch (err) {
    console.warn('[compressLocalVideoFile] Video compression skipped:', err);
    return file;
  } finally {
    try {
      video.removeAttribute('src');
      video.load();
      if (video.parentNode) video.parentNode.removeChild(video);
    } catch {
      // ignore
    }
    URL.revokeObjectURL(sourceUrl);
  }
};

export const sortPurities = (list = []) => {
  const getKaratNum = (item) => {
    if (typeof item === 'object' && item?.karat !== undefined && item?.karat !== null && Number(item.karat) > 0) {
      return Number(item.karat);
    }
    const name = typeof item === 'string' ? item : item?.name || '';
    const match = name.match(/(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : 999;
  };

  return [...list].sort((a, b) => {
    const orderA = typeof a === 'object' && a?.order !== undefined && a?.order !== null ? Number(a.order) : 0;
    const orderB = typeof b === 'object' && b?.order !== undefined && b?.order !== null ? Number(b.order) : 0;
    if (orderA > 0 && orderB > 0 && orderA !== orderB) {
      return orderA - orderB;
    }
    if (orderA > 0 && (!orderB || orderB === 0)) return -1;
    if (orderB > 0 && (!orderA || orderA === 0)) return 1;

    const karatA = getKaratNum(a);
    const karatB = getKaratNum(b);
    if (karatA !== karatB) {
      return karatA - karatB;
    }

    const nameA = typeof a === 'string' ? a : a?.name || '';
    const nameB = typeof b === 'string' ? b : b?.name || '';
    return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: 'base' });
  });
};
