import type { Size } from "../../core/geometry";
import { err, ok, type Result } from "../../core/result";

const readUint32BE = (bytes: Uint8Array, offset: number): number =>
  ((bytes[offset] ?? 0) << 24 >>> 0) + ((bytes[offset + 1] ?? 0) << 16) + ((bytes[offset + 2] ?? 0) << 8) + (bytes[offset + 3] ?? 0);

const readUint16BE = (bytes: Uint8Array, offset: number): number =>
  ((bytes[offset] ?? 0) << 8) + (bytes[offset + 1] ?? 0);

/** Width and height from the PNG IHDR chunk, which always starts at byte 16. */
export function pngSize(bytes: Uint8Array): Result<Size> {
  if (bytes.length < 24) return err("This PNG file looks incomplete.");
  const width = readUint32BE(bytes, 16);
  const height = readUint32BE(bytes, 20);
  return width > 0 && height > 0 ? ok({ width, height }) : err("This PNG file has no size.");
}

// Start-of-frame markers carry the image size. C4 (DHT), C8 (JPG) and CC (DAC) are not frames.
const isStartOfFrame = (marker: number): boolean =>
  marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

/** Width and height from the first JPEG start-of-frame segment. */
export function jpegSize(bytes: Uint8Array): Result<Size> {
  let offset = 2; // skip the FFD8 start-of-image marker
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return err("This JPEG file looks damaged.");
    const marker = bytes[offset + 1] ?? 0;
    if (marker === 0xff) {
      offset += 1; // padding byte
      continue;
    }
    if (isStartOfFrame(marker)) {
      const height = readUint16BE(bytes, offset + 5);
      const width = readUint16BE(bytes, offset + 7);
      return width > 0 && height > 0 ? ok({ width, height }) : err("This JPEG file has no size.");
    }
    offset += 2 + readUint16BE(bytes, offset + 2);
  }
  return err("Couldn't find the size of this JPEG file.");
}
