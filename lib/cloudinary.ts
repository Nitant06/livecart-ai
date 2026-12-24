import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function uploadImage(file: File, folder: string): Promise<string> {
  // Read the file
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Convert binary bytes into a Base64 text string
  const base64 = buffer.toString("base64");
  const dataUri = `data:${file.type};base64,${base64}`;

  // Upload to Cloudinary inside a neat subfolder
  const result = await cloudinary.uploader.upload(dataUri, {
    folder: `livecart-ai${folder}`,
  });

  // Return the permanent HTTPS image URL
  return result.secure_url;
}
