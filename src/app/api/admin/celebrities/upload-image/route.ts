import { NextResponse } from "next/server";
import { handleApiError, ValidationError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { uploadCatalogImage } from "@/server/services/storage.service";

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = formData.get("folder") === "categories" ? "categories" : "celebrities";

    if (!(file instanceof File)) {
      throw new ValidationError("Image file is required");
    }

    const result = await uploadCatalogImage(file, folder);
    return NextResponse.json({ data: result, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
