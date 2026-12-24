import { uploadImage } from "@/lib/cloudinary";
import { getSession } from "@/lib/get-session";
import { NextResponse } from "next/server";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    // 1. Security: Only logged-in sellers can use this endpoint
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Read multipart form data
    const formData = await req.formData();
    const file = formData.get("file");

    // 3. Validate that a real image file under 5MB was sent
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only image files are allowed" },
        { status: 400 },
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File must be under 5MB" },
        { status: 400 },
      );
    }

    // 4. Upload to Cloudinary and return the live URL
    const imageUrl = await uploadImage(file, "products");
    return NextResponse.json({ url: imageUrl }, { status: 200 });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
  }
}
