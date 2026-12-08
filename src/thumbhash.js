// Thin wrapper around the `thumbhash` package's browser decoder.
// Install once: npm install thumbhash
import { thumbHashToDataURL } from 'thumbhash';

/**
 * Turns a stored base64 ThumbHash string (see src/thumbhashes.js) into a
 * tiny blurred `data:` URL you can drop straight into a background-image
 * or <img src>. Returns null if there's no hash yet, or if it's malformed,
 * so callers can fall back to a plain skeleton shimmer instead.
 */
export function thumbHashToUrl(base64Hash) {
  if (!base64Hash) return null;
  try {
    const binary = atob(base64Hash);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return thumbHashToDataURL(bytes);
  } catch (err) {
    console.warn('[thumbhash] could not decode hash, falling back to shimmer:', err);
    return null;
  }
}
//node src/generate-thumbhashes.js