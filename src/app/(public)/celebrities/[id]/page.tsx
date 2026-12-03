import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/server/db/server";
import { CelebrityProfile } from "@/features/voting/CelebrityProfile";

export const dynamic = "force-dynamic";

export default async function CelebrityProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: celebrity } = await supabase
    .from("celebrities")
    .select("id, full_name, stage_name, bio, image_path")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (!celebrity) {
    notFound();
  }

  const { data: noms } = await supabase
    .from("nominations")
    .select("id, category_id, categories(id, name)")
    .eq("celebrity_id", id)
    .eq("is_active", true);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const imageUrl = celebrity.image_path
    ? `${supabaseUrl}/storage/v1/object/public/nominees/${celebrity.image_path}`
    : null;

  const nominations = (noms ?? []).map((n) => {
    const cat = Array.isArray(n.categories) ? n.categories[0] : n.categories;
    return {
      nominationId: n.id,
      categoryId: n.category_id,
      categoryName: cat?.name ?? "Award Category",
    };
  });

  return (
    <CelebrityProfile
      fullName={celebrity.full_name}
      stageName={celebrity.stage_name}
      bio={celebrity.bio}
      imageUrl={imageUrl}
      nominations={nominations}
    />
  );
}
