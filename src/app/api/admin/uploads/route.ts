import { isAdmin, validOrigin } from "@/lib/auth";
import { ASSET_FOLDERS, saveUploadedImage, type AssetFolder } from "@/lib/assets";

const MAX_BYTES = 15 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: Request) {
  if (!validOrigin(request) || !await isAdmin()) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const form = await request.formData();
    const folder = String(form.get("folder") || "") as AssetFolder;
    const name = String(form.get("name") || "tour");
    if (!ASSET_FOLDERS.includes(folder)) return Response.json({ error: "Invalid image folder." }, { status: 400 });
    const files = form.getAll("files").filter((value): value is File => value instanceof File);
    if (!files.length) return Response.json({ error: "Please choose at least one image." }, { status: 400 });
    if (files.length > 20) return Response.json({ error: "Upload up to 20 images at a time." }, { status: 400 });
    for (const file of files) {
      if (!TYPES.includes(file.type)) return Response.json({ error: `${file.name}: use JPG, PNG or WebP images.` }, { status: 400 });
      if (file.size > MAX_BYTES) return Response.json({ error: `${file.name}: images must be under 15 MB.` }, { status: 400 });
    }
    const paths: string[] = [];
    for (const file of files) paths.push(await saveUploadedImage(file, folder, name));
    return Response.json({ ok: true, paths });
  } catch (error) {
    console.error("Image upload failed:", error);
    return Response.json({ error: "Could not process the image. Please try a different file." }, { status: 500 });
  }
}
