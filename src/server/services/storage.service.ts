import "server-only";

import { ValidationError } from "@/lib/errors";
import { createServiceRoleClient } from "@/server/db/server";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const BUCKET = "nominees";

export async function uploadCatalogImage(
  file: File,
  folder: "celebrities" | "categories" = "celebrities",
) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new ValidationError("Only JPEG, PNG, and WebP images are allowed");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ValidationError("Image must be 5MB or smaller");
  }

  const ext = file.type.split("/")[1] ?? "jpg";
  const imagePath = `${folder}/${crypto.randomUUID()}.${ext}`;
  const db = createServiceRoleClient();

  const { error } = await db.storage.from(BUCKET).upload(imagePath, file, {
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const {
    data: { publicUrl },
  } = db.storage.from(BUCKET).getPublicUrl(imagePath);

  return { imagePath, publicUrl };
}

export async function deleteCatalogImageIfUnused(imagePath: string | null | undefined) {
  if (!imagePath) return;

  const db = createServiceRoleClient();
  const [{ count: celCount }, { count: catCount }] = await Promise.all([
    db.from("celebrities").select("id", { count: "exact", head: true }).eq("image_path", imagePath),
    db.from("categories").select("id", { count: "exact", head: true }).eq("image_path", imagePath),
  ]);

  if ((celCount ?? 0) === 0 && (catCount ?? 0) === 0) {
    await db.storage.from(BUCKET).remove([imagePath]);
  }
}
