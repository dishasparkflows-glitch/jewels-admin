import PropTypes from 'prop-types';
import { HiOutlineDocumentText, HiOutlineFilm, HiOutlineMusicNote, HiOutlineDocument } from 'react-icons/hi';
import { getFileExtension, getMediaKind } from '../../utils/mediaType';

/**
 * Unified thumbnail & lightbox preview renderer supporting images, MP4/videos,
 * audio files, PDFs, and arbitrary uploaded file formats.
 */
export default function MediaAssetPreview({
  url,
  name = '',
  mimeType = '',
  alt = 'Media Preview',
  mode = 'thumb',
  className = '',
  style,
  onClick,
  imgProps = {},
}) {
  const resolvedUrlKind = url && !url.startsWith('blob:') ? getMediaKind(url, mimeType) : '';
  const nameKind = getMediaKind(name, mimeType);
  const kind = resolvedUrlKind && resolvedUrlKind !== 'image' ? resolvedUrlKind : (nameKind || resolvedUrlKind || 'image');
  const ext = getFileExtension(url && !url.startsWith('blob:') ? url : (name || url), mimeType);

  if (kind === 'video') {
    if (mode === 'lightbox') {
      return (
        <video
          src={url}
          controls
          autoPlay
          playsInline
          style={style}
          onClick={onClick}
          className={className || 'max-h-[62vh] max-w-full rounded-xl bg-black shadow-2xl'}
        />
      );
    }
    return (
      <div
        className="relative h-full w-full bg-stone-900 overflow-hidden"
        style={style}
        onClick={onClick}
      >
        <video
          src={url}
          muted
          loop
          playsInline
          autoPlay
          className={className || 'h-full w-full object-cover'}
        />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 z-10 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
          <HiOutlineFilm className="h-2.5 w-2.5" />
          <span>{ext}</span>
        </span>
      </div>
    );
  }

  if (kind === 'audio') {
    if (mode === 'lightbox') {
      return (
        <div
          style={style}
          onClick={onClick}
          className="flex flex-col items-center justify-center gap-4 p-6 rounded-2xl bg-white/95 border border-stone-200 text-stone-800 shadow-lg w-full max-w-md"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8b6c3a]/15 text-[#8b6c3a]">
            <HiOutlineMusicNote className="h-7 w-7" />
          </div>
          {name && <p className="text-xs font-semibold text-stone-700 truncate max-w-full">{name}</p>}
          <audio src={url} controls className="w-full" />
        </div>
      );
    }
    return (
      <div
        style={style}
        onClick={onClick}
        className="flex h-full w-full flex-col items-center justify-center gap-1 bg-stone-100 text-stone-600 p-2"
      >
        <HiOutlineMusicNote className="h-6 w-6 text-[#8b6c3a]" />
        <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-stone-700">
          {ext}
        </span>
      </div>
    );
  }

  if (kind === 'pdf' || kind === 'file') {
    if (mode === 'lightbox') {
      if (kind === 'pdf') {
        return (
          <iframe
            src={url}
            title={alt}
            style={style}
            className="w-full h-[60vh] rounded-xl bg-white border border-stone-200 shadow-xl"
          />
        );
      }
      return (
        <div
          style={style}
          onClick={onClick}
          className="flex flex-col items-center justify-center gap-3 p-8 rounded-2xl bg-white/95 border border-stone-200 text-stone-800 shadow-lg text-center max-w-md"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#8b6c3a]/12 text-[#8b6c3a]">
            <HiOutlineDocument className="h-8 w-8" />
          </div>
          <div>
            <span className="inline-block rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-700">
              {ext} File
            </span>
            {name && <p className="mt-2 text-xs font-semibold text-stone-800 break-all">{name}</p>}
          </div>
        </div>
      );
    }

    const FileIcon = kind === 'pdf' ? HiOutlineDocumentText : HiOutlineDocument;
    return (
      <div
        style={style}
        onClick={onClick}
        className="flex h-full w-full flex-col items-center justify-center gap-1 bg-stone-100 text-stone-600 p-2"
      >
        <FileIcon className="h-6 w-6 text-[#8b6c3a]" />
        <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-stone-700 max-w-full truncate">
          {ext}
        </span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      style={style}
      onClick={onClick}
      className={
        className ||
        (mode === 'lightbox'
          ? 'max-h-[62vh] max-w-full rounded-xl object-contain shadow-2xl'
          : 'h-full w-full object-cover')
      }
      {...imgProps}
    />
  );
}

MediaAssetPreview.propTypes = {
  url: PropTypes.string,
  name: PropTypes.string,
  mimeType: PropTypes.string,
  alt: PropTypes.string,
  mode: PropTypes.oneOf(['thumb', 'lightbox']),
  className: PropTypes.string,
  style: PropTypes.object,
  onClick: PropTypes.func,
  imgProps: PropTypes.object,
};
