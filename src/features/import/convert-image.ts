import { err, ok, type Result } from "../../core/result";

/**
 * Re-encodes an image the PDF library can't embed directly (e.g. WebP) as PNG.
 * Browser only: relies on the browser's own image decoder.
 */
export async function convertToPng(bytes: Uint8Array, mimeType: string): Promise<Result<Uint8Array>> {
  try {
    const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: mimeType }));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) return err("Your browser couldn't convert this image.");
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return err("Your browser couldn't convert this image.");
    return ok(new Uint8Array(await blob.arrayBuffer()));
  } catch {
    return err("Your browser couldn't open this image.");
  }
}
