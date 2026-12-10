const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|avi|mkv|ogv)(?:[?#]|$)/i;
const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|flac|aac)(?:[?#]|$)/i;
const PDF_EXT_RE = /\.pdf(?:[?#]|$)/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|avif|svg|bmp|ico|tiff?)(?:[?#]|$)/i;

/**
 * Extracts a clean uppercase file extension from a URL, key, filename, or MIME type.
 */
export function getFileExtension(urlOrName = '', mimeType = '') {
  const source = String(urlOrName || '').trim();
  const cleanSource = source.split(/[?#]/)[0];
  const extMatch = cleanSource.match(/\.([a-z0-9]{1,10})$/i);
  if (extMatch) {
    return extMatch[1].toUpperCase();
  }

  const normalizedMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  if (normalizedMime && normalizedMime.includes('/')) {
    const sub = normalizedMime.split('/')[1].split('+')[0].replace(/[^a-z0-9]/gi, '').toUpperCase();
    if (sub && sub !== 'OCTETSTREAM') {
      return sub === 'QUICKTIME' ? 'MOV' : sub === 'MPEG' ? 'MP3' : sub;
    }
  }

  return 'FILE';
}

/**
 * Classifies a file or URL into 'video', 'audio', 'pdf', 'image', or 'file'.
 */
export function getMediaKind(urlOrName = '', mimeType = '') {
  const mime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/')) return 'image';

  const source = String(urlOrName || '').trim();
  if (VIDEO_EXT_RE.test(source)) return 'video';
  if (AUDIO_EXT_RE.test(source)) return 'audio';
  if (PDF_EXT_RE.test(source)) return 'pdf';
  if (IMAGE_EXT_RE.test(source)) return 'image';

  // Unknown non-empty filename without image extension -> treat as generic file
  if (source && !source.startsWith('blob:') && !source.startsWith('data:image/')) {
    const extMatch = source.split(/[?#]/)[0].match(/\.([a-z0-9]{1,10})$/i);
    if (extMatch) return 'file';
  }

  return mime ? 'file' : 'image';
}
