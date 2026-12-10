import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  HiOutlineX,
  HiOutlinePlus,
  HiOutlineMinus,
  HiOutlineRefresh,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineExternalLink,
} from 'react-icons/hi';
import MediaAssetPreview from './MediaAssetPreview';
import { getMediaKind } from '../../utils/mediaType';

/**
 * Universal Luxury Image Preview Modal
 * Full-featured lightbox with zoom (- / +), drag-to-pan, mouse wheel zoom,
 * double-click toggle, gallery navigation, and keyboard shortcuts.
 */
export default function ImagePreviewModal({
  isOpen,
  imageUrl,
  gallery = [],
  title = '',
  initialIndex = 0,
  onClose,
}) {
  // Normalize gallery list
  const normalizedGallery = React.useMemo(() => {
    if (Array.isArray(gallery) && gallery.length > 0) {
      return gallery.map((item) =>
        typeof item === 'string' ? { url: item, title } : item
      );
    }
    if (imageUrl) {
      return [{ url: imageUrl, title }];
    }
    return [];
  }, [gallery, imageUrl, title]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const overlayRef = useRef(null);
  const viewportRef = useRef(null);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // Sync current index when modal opens
  useEffect(() => {
    if (isOpen) {
      const idx =
        initialIndex >= 0 && initialIndex < normalizedGallery.length
          ? initialIndex
          : 0;
      setCurrentIndex(idx);
      setZoomScale(1);
      setPanPosition({ x: 0, y: 0 });
      setIsDragging(false);
    }
  }, [isOpen, initialIndex, normalizedGallery.length]);

  const currentItem = normalizedGallery[currentIndex] || null;
  const currentUrl = currentItem?.url || imageUrl;
  const currentTitle = currentItem?.title || title || 'Media Preview';
  const currentKind = getMediaKind(currentUrl);
  const isImageKind = currentKind === 'image';

  // Zoom handlers
  const handleZoomIn = (e) => {
    e?.stopPropagation?.();
    setZoomScale((prev) => Math.min(Number((prev + 0.25).toFixed(2)), 4));
  };

  const handleZoomOut = (e) => {
    e?.stopPropagation?.();
    setZoomScale((prev) => {
      const next = Math.max(Number((prev - 0.25).toFixed(2)), 0.5);
      if (next <= 1) setPanPosition({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetZoom = (e) => {
    e?.stopPropagation?.();
    setZoomScale(1);
    setPanPosition({ x: 0, y: 0 });
  };

  // Gallery navigation
  const handlePrev = (e) => {
    e?.stopPropagation?.();
    if (normalizedGallery.length <= 1) return;
    const nextIdx =
      (currentIndex - 1 + normalizedGallery.length) % normalizedGallery.length;
    setCurrentIndex(nextIdx);
    setZoomScale(1);
    setPanPosition({ x: 0, y: 0 });
  };

  const handleNext = (e) => {
    e?.stopPropagation?.();
    if (normalizedGallery.length <= 1) return;
    const nextIdx = (currentIndex + 1) % normalizedGallery.length;
    setCurrentIndex(nextIdx);
    setZoomScale(1);
    setPanPosition({ x: 0, y: 0 });
  };

  // Drag & Pan handlers
  const handleMouseDown = (e) => {
    if (zoomScale <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - panPosition.x,
      y: e.clientY - panPosition.y,
    };
  };

  const handleMouseMove = (e) => {
    if (!isDragging || zoomScale <= 1) return;
    setPanPosition({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Prevent background page scroll & handle mouse wheel zoom with non-passive listener
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const overlayEl = overlayRef.current;
    const onNativeWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (viewportRef.current && viewportRef.current.contains(e.target)) {
        if (e.deltaY < 0) {
          setZoomScale((prev) => Math.min(Number((prev + 0.2).toFixed(2)), 4));
        } else {
          setZoomScale((prev) => {
            const next = Math.max(Number((prev - 0.2).toFixed(2)), 0.5);
            if (next <= 1) setPanPosition({ x: 0, y: 0 });
            return next;
          });
        }
      }
    };

    if (overlayEl) {
      overlayEl.addEventListener('wheel', onNativeWheel, { passive: false });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      if (overlayEl) {
        overlayEl.removeEventListener('wheel', onNativeWheel);
      }
    };
  }, [isOpen]);

  // Double click toggle zoom
  const handleDoubleClick = (e) => {
    e.stopPropagation();
    if (zoomScale > 1) {
      handleResetZoom();
    } else {
      setZoomScale(2);
    }
  };

  // Keyboard navigation & controls
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-') {
        handleZoomOut();
      } else if (e.key === '0') {
        handleResetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex, normalizedGallery.length]);

  if (!isOpen || !currentUrl) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-stone-950/55 backdrop-blur-sm animate-fadeIn select-none overscroll-contain"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl lg:max-w-6xl h-[82vh] sm:h-[85vh] bg-white rounded-2xl border border-stone-200/80 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ─── Top Bar: Meta Info & Controls ─── */}
        <div className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-stone-200/80 bg-white z-20 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span
              style={{
                backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.1)',
                color: 'var(--theme-primary, #8b6f4e)',
                borderColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.25)',
              }}
              className="px-3 py-1 rounded-full text-xs font-mono font-semibold border shrink-0"
            >
              {normalizedGallery.length > 1
                ? `Image ${currentIndex + 1} of ${normalizedGallery.length}`
                : 'Image Preview'}
            </span>
            {currentTitle && (
              <span className="text-xs sm:text-sm font-semibold text-stone-800 truncate max-w-xs sm:max-w-md">
                {currentTitle}
              </span>
            )}
            <span className="text-xs text-stone-400 hidden md:inline">
              &bull; Scroll or use <kbd className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 font-mono text-stone-600 text-[11px]">-</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 font-mono text-stone-600 text-[11px]">+</kbd> to zoom &bull; Drag to pan
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Open full resolution in new tab */}
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-xl bg-stone-50 hover:bg-stone-100 active:scale-95 text-stone-600 hover:text-stone-900 flex items-center justify-center transition-all cursor-pointer border border-stone-200/80"
              title="Open original image in new tab"
            >
              <HiOutlineExternalLink className="w-4 h-4" />
            </a>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-stone-50 hover:bg-stone-100 active:scale-95 text-stone-500 hover:text-stone-900 flex items-center justify-center transition-all cursor-pointer border border-stone-200/80"
              title="Close (Esc)"
            >
              <HiOutlineX className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ─── Main Image Viewport ─── */}
        <div
          ref={viewportRef}
          className="relative flex-1 w-full flex items-center justify-center overflow-hidden bg-stone-50/70 overscroll-contain"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Navigation Arrow: Previous */}
          {normalizedGallery.length > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/95 hover:bg-white text-stone-700 hover:text-stone-950 flex items-center justify-center transition-all cursor-pointer shadow-md border border-stone-200/80 hover:scale-105 active:scale-95"
              title="Previous image (Left Arrow)"
            >
              <HiOutlineChevronLeft className="w-5 h-5 stroke-[2.2]" />
            </button>
          )}

          {/* Navigation Arrow: Next */}
          {normalizedGallery.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/95 hover:bg-white text-stone-700 hover:text-stone-950 flex items-center justify-center transition-all cursor-pointer shadow-md border border-stone-200/80 hover:scale-105 active:scale-95"
              title="Next image (Right Arrow)"
            >
              <HiOutlineChevronRight className="w-5 h-5 stroke-[2.2]" />
            </button>
          )}

          {/* Scaled & Panned Media */}
          {isImageKind ? (
            <>
              <div
                style={{
                  transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomScale})`,
                  transformOrigin: 'center center',
                  transition: isDragging ? 'none' : 'transform 0.15s cubic-bezier(0.2, 0, 0, 1)',
                  cursor: zoomScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                }}
                onDoubleClick={handleDoubleClick}
                className="w-full h-full flex items-center justify-center p-4 sm:p-8 pb-16 sm:pb-20 select-none"
              >
                <img
                  src={currentUrl}
                  alt={currentTitle}
                  draggable={false}
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl shadow-lg bg-white ring-1 ring-stone-900/5 pointer-events-none select-none"
                />
              </div>

              {/* ─── Floating Zoom Control Bar ─── */}
              <div
                className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 border border-stone-200/80 text-stone-700 shadow-lg backdrop-blur-md"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Zoom Out Button (-) */}
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoomScale <= 0.5}
                  className="w-8 h-8 rounded-full hover:bg-stone-100 active:scale-95 flex items-center justify-center text-stone-600 hover:text-stone-900 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Zoom Out (-)"
                >
                  <HiOutlineMinus className="w-4 h-4 stroke-[2.2]" />
                </button>

                {/* Reset / Percentage Display */}
                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="px-2.5 h-8 rounded-full hover:bg-stone-100 text-xs font-mono font-semibold text-stone-800 flex items-center justify-center cursor-pointer transition-colors min-w-[48px]"
                  title="Click to reset (100%)"
                >
                  {Math.round(zoomScale * 100)}%
                </button>

                {/* Zoom In Button (+) */}
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoomScale >= 4}
                  className="w-8 h-8 rounded-full hover:bg-stone-100 active:scale-95 flex items-center justify-center text-stone-600 hover:text-stone-900 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Zoom In (+)"
                >
                  <HiOutlinePlus className="w-4 h-4 stroke-[2.2]" />
                </button>

                <div className="w-px h-4 bg-stone-200 mx-1" />

                {/* Reset to 1:1 Icon */}
                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="w-8 h-8 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-900 flex items-center justify-center transition-colors cursor-pointer"
                  title="Reset zoom to 100% (0)"
                >
                  <HiOutlineRefresh className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center p-4 sm:p-8">
              <MediaAssetPreview
                url={currentUrl}
                name={currentTitle}
                alt={currentTitle}
                mode="lightbox"
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

