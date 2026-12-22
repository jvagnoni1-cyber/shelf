/** Opens the phone's share menu with a picture, or saves it where there is
 * none. Resolves to a message for the page ("" when there is nothing to say). */
export async function sharePicture(blob: Blob, name: string): Promise<string> {
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "";
    } catch (error) {
      // Closing the share menu is not a failure. Anything else falls through
      // to saving, such as a phone that says the picture took too long to make.
      if (error instanceof DOMException && error.name === "AbortError") return "";
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return `Saved as ${name}.`;
}
