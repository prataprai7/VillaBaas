const LONGEST_SIDE = 1600;
const MOST_BYTES = 1_300_000; // the API takes 1.5 MB
const QUALITIES = [0.84, 0.7, 0.5];

/**
 * A photo from the visitor's device, small enough to send. Drawing it again
 * also leaves out what the camera wrote in the file, such as where it was taken.
 * Throws when the browser can't open the file.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff"; // under a see-through PNG
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();

  let photo: Blob | null = null;
  for (const quality of QUALITIES) {
    photo = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (photo && photo.size <= MOST_BYTES) return photo;
  }
  if (!photo) throw new Error("The photo could not be made smaller");
  return photo;
}
