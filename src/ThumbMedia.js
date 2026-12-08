import React, { useEffect, useState } from 'react';
import { thumbHashToUrl } from './thumbhash';
import { getHash } from './thumbhashes';

/**
 * Preloads `src` with a plain Image() and reports once it's actually
 * decoded. Used for CSS background-image tiles, which don't fire their
 * own load event the way an <img> does.
 */
export function useImagePreload(src) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!src) return undefined;
    setLoaded(false);
    let cancelled = false;
    const img = new Image();
    img.src = src;
    if (img.complete) {
      setLoaded(true);
      return undefined;
    }
    img.onload = () => {
      if (!cancelled) setLoaded(true);
    };
    return () => {
      cancelled = true;
    };
  }, [src]);
  return loaded;
}

/**
 * Drop-in replacement for <img>: shows a decoded ThumbHash (or, until
 * you've generated one, a generic shimmer skeleton) behind the real image
 * and cross-fades to it once it's loaded.
 *
 * `className`/`style` land on the real <img> itself, exactly like a plain
 * <img> would — so anything that depends on the image's own intrinsic/
 * replaced-element sizing (e.g. a `width:auto;height:auto` "shrink the
 * panel to the photo" trick) keeps working unchanged. The wrapper is a
 * plain `inline-block` span that hugs the <img> by default; pass
 * `wrapStyle` to override that when you need it to fill a fixed-size
 * parent instead (e.g. `{ display: 'block', width: '100%', height: '100%' }`).
 */
export function ThumbImg({ file, src, alt, className = '', style, wrapStyle, onLoad, useHash = true, ...rest }) {
  const [loaded, setLoaded] = useState(false);
  // If `src` changes under an already-mounted instance (e.g. a
  // before/after toggle re-using the same <img>), bring the placeholder
  // back instead of leaving a blank gap while the new image loads.
  useEffect(() => {
    setLoaded(false);
  }, [src]);
  // useHash={false} skips the blurred ThumbHash and shows the plain shimmer
  // skeleton instead (used for the grading images).
  const placeholderUrl = useHash ? thumbHashToUrl(getHash(file || src)) : null;

  return (
    <span className="thumb-wrap" style={wrapStyle}>
      <img
        src={src}
        alt={alt}
        className={`${className} thumb-img ${loaded ? 'thumb-img--loaded' : ''}`}
        style={style}
        loading="lazy"
        decoding="async"
        onLoad={(e) => {
          setLoaded(true);
          if (onLoad) onLoad(e);
        }}
        {...rest}
      />
      <span
        className={`thumb-placeholder ${placeholderUrl ? '' : 'skeleton-shimmer'} ${loaded ? 'thumb-placeholder--hidden' : ''}`}
        style={placeholderUrl ? { backgroundImage: `url(${placeholderUrl})` } : undefined}
        aria-hidden="true"
      />
    </span>
  );
}

/**
 * For CSS background-image tiles (project/motion/mak cards) and the CV
 * image, where the real image element has to stay exactly where it is —
 * its class carries per-card background-position/size/filter rules (or,
 * for the CV, the intrinsic-sizing trick) we don't want to disturb.
 * Render this as an absolutely-positioned sibling placed BEFORE that
 * element in the same positioned parent; it paints behind it and is
 * purely decorative, fading out via `hidden`.
 */
export function ThumbTilePlaceholder({ file, hidden, className = '' }) {
  const placeholderUrl = thumbHashToUrl(getHash(file));
  return (
    <div
      className={`thumb-placeholder thumb-placeholder--tile ${placeholderUrl ? '' : 'skeleton-shimmer'} ${hidden ? 'thumb-placeholder--hidden' : ''} ${className}`}
      style={placeholderUrl ? { backgroundImage: `url(${placeholderUrl})` } : undefined}
      aria-hidden="true"
    />
  );
}