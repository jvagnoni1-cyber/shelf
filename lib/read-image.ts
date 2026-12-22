/** Shrinks a chosen picture so it fits in this device's storage. `width`
 * limits the width alone (covers); `side` the longer side (photos). */
export async function imageFileToDataUrl(file: File, limit: { width: number } | { side: number } = { width: 400 }): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("That picture could not be read. Try a JPEG or PNG."); });
  const scale = Math.min(1, "width" in limit ? limit.width / bitmap.width : limit.side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = canvas.toDataURL("image/webp", 0.8);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.82);
}
