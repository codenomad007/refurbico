"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

export function ListingGallery({ images, title }: { images: string[]; title: string }) {
  const urls = useMemo(() => {
    const u = images.filter(Boolean);
    return u.length ? Array.from(new Set(u)) : [];
  }, [images]);

  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  useEffect(() => {
    setActive(0);
  }, [urls.join("|")]);

  useEffect(() => {
    if (!lightbox) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") setActive((i) => Math.min(urls.length - 1, i + 1));
      if (e.key === "ArrowLeft") setActive((i) => Math.max(0, i - 1));
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightbox, urls.length]);

  const safeIndex = urls.length ? Math.min(active, urls.length - 1) : 0;
  const current = urls[safeIndex];

  const go = useCallback(
    (dir: -1 | 1) => {
      setActive((i) => {
        const n = urls.length;
        if (!n) return 0;
        return (i + dir + n) % n;
      });
    },
    [urls.length]
  );

  if (!urls.length) {
    return (
      <div className="listingGallery listingGalleryEmpty" aria-label="Photos">
        <div className="listingGalleryMain listingGalleryMainEmpty">No photos yet</div>
      </div>
    );
  }

  return (
    <div className="listingGallery" aria-label="Photos">
      <button
        type="button"
        className="listingGalleryMain"
        onClick={() => setLightbox(true)}
        aria-label={`View photo ${safeIndex + 1} of ${urls.length} full screen`}
      >
        <img className="listingGalleryMainImg" src={current} alt={`${title} — photo ${safeIndex + 1}`} />
        <span className="listingGalleryZoomHint">Click to enlarge</span>
      </button>

      {urls.length > 1 ? (
        <div className="listingGalleryThumbs" role="tablist" aria-label="Photo thumbnails">
          {urls.map((u, i) => (
            <button
              key={`${u}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === safeIndex}
              className={`listingGalleryThumb${i === safeIndex ? " listingGalleryThumbActive" : ""}`}
              onClick={() => setActive(i)}
            >
              <img src={u} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}

      {lightbox ? (
        <div
          className="listingGalleryLightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          onClick={() => setLightbox(false)}
        >
          <div className="listingGalleryLightboxInner" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="listingGalleryLbClose" onClick={() => setLightbox(false)} aria-label="Close">
              ×
            </button>
            {urls.length > 1 ? (
              <button type="button" className="listingGalleryLbNav listingGalleryLbPrev" onClick={() => go(-1)} aria-label="Previous photo">
                ‹
              </button>
            ) : null}
            <img className="listingGalleryLbImg" src={current} alt={`${title} — photo ${safeIndex + 1}`} />
            {urls.length > 1 ? (
              <button type="button" className="listingGalleryLbNav listingGalleryLbNext" onClick={() => go(1)} aria-label="Next photo">
                ›
              </button>
            ) : null}
            <div className="listingGalleryLbMeta">
              {safeIndex + 1} / {urls.length}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
