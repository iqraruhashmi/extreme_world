import { randomBytes } from "crypto";
import { readFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { uploadedImages } from "@/db/schema";

/**
 * Two separate image systems:
 * 1. Static website images live in `public/images/` and are referenced at `/images/<filename>.jpg`
 *    (home page, destinations, journal, page heroes … everything except tours).
 * 2. Tour images (cover, hero carousel, gallery, itinerary days) are dynamic: uploaded from the admin
 *    dashboard, converted to WebP and stored in the `uploaded_images` database table. They are referenced
 *    as `/assets/<folder>/<filename>.webp` and served by `src/app/assets/[...path]/route.ts`.
 *    Storing them in Postgres means they survive redeploys and work on read-only/serverless hosts.
 */
export const ASSET_FOLDERS = ["tours", "trekking", "tour-gallery", "destinations"] as const;
export type AssetFolder = (typeof ASSET_FOLDERS)[number];

const ASSET_PATH_RE = /^\/assets\/(tours|trekking|tour-gallery|destinations)\/[a-z0-9-]+\.(webp|jpe?g|png)$/i;

const MAX_WIDTH: Record<AssetFolder, number> = {
  tours: 2000,
  trekking: 2000,
  "tour-gallery": 1600,
  destinations: 1800,
};

function safeBaseName(baseName: string) {
  return (
    baseName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "image"
  );
}

async function storeImage(input: Buffer, folder: AssetFolder, baseName: string): Promise<string> {
  if (!ASSET_FOLDERS.includes(folder)) throw new Error("Invalid folder.");
  if (!(await ensureDatabaseSchema())) throw new Error("Database is not available.");
  const output = await sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: MAX_WIDTH[folder], height: MAX_WIDTH[folder], fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  const publicPath = `/assets/${folder}/${safeBaseName(baseName)}-${randomBytes(4).toString("hex")}.webp`;
  await db.insert(uploadedImages).values({ path: publicPath, folder, mime: "image/webp", data: output, size: output.length });
  return publicPath;
}

/** Convert an uploaded image to WebP and store it in the database. Returns its public `/assets/...` path. */
export async function saveUploadedImage(file: File, folder: AssetFolder, baseName: string): Promise<string> {
  return storeImage(Buffer.from(await file.arrayBuffer()), folder, baseName);
}

/**
 * Copy a static `/images/<file>` picture into the database as a tour asset.
 * Returns the new `/assets/...` path, or null when the static file is not present.
 */
export async function importStaticImage(staticPath: string, folder: AssetFolder, baseName: string): Promise<string | null> {
  const match = /^\/images\/([A-Za-z0-9_.-]+\.(?:webp|jpe?g|png))$/i.exec(staticPath);
  if (!match) return null;
  let input: Buffer;
  try {
    // Statically scoped to public/images so the bundler traces just that folder.
    input = await readFile(path.join(process.cwd(), "public", "images", match[1]));
  } catch {
    return null;
  }
  return storeImage(input, folder, baseName);
}

/** Load an uploaded image from the database. */
export async function readAsset(publicPath: string): Promise<{ data: Buffer; mime: string } | null> {
  if (!ASSET_PATH_RE.test(publicPath)) return null;
  try {
    if (await ensureDatabaseSchema()) {
      const [row] = await db
        .select({ data: uploadedImages.data, mime: uploadedImages.mime })
        .from(uploadedImages)
        .where(eq(uploadedImages.path, publicPath))
        .limit(1);
      if (row) return { data: row.data, mime: row.mime };
    }
  } catch (error) {
    console.error("[assets] database read failed:", error instanceof Error ? error.message : error);
  }
  return null;
}

export async function deleteAsset(publicPath: string) {
  if (!ASSET_PATH_RE.test(publicPath)) return;
  try {
    await db.delete(uploadedImages).where(eq(uploadedImages.path, publicPath));
  } catch {
    /* non-fatal */
  }
}

export const isLocalImagePath = (value: string) =>
  /^\/(assets|images)\/[A-Za-z0-9/_.-]+\.(webp|jpe?g|png)$/i.test(value) && !value.includes("..");
