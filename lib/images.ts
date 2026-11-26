import sharp from "sharp";

/** Width of the copy used by the browse grid. */
export const THUMB_WIDTH = 300;

export type StoredImage = { bytes: Uint8Array<ArrayBuffer>; type: string };

/**
 * Small WebP copy of an uploaded photo. Resizing happens once, at upload time,
 * so the browse grid only transfers ~20 KB per card instead of ~700 KB.
 */
export async function makeThumb(source: Uint8Array): Promise<StoredImage> {
  const out = await sharp(Buffer.from(source))
    .rotate() // honour EXIF orientation from phone cameras
    .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();

  // copy into a plain ArrayBuffer-backed view: Prisma's Bytes type does not
  // accept a Buffer's ArrayBufferLike backing store
  const bytes = new Uint8Array(out.byteLength);
  bytes.set(out);

  return { bytes, type: "image/webp" };
}
