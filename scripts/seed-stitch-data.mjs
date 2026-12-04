/**
 * Populates Supabase Storage (nominees bucket) and PostgreSQL with the
 * Aurelia Awards data & celebrity portraits extracted from Google Stitch.
 * Reads credentials from .env.local / environment variables.
 */
import fs from "fs";
import path from "path";
import dns from "dns";
import net from "net";
import { createClient } from "@supabase/supabase-js";

dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const db = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const CELEBRITIES = [
  {
    fullName: "Elena Vance",
    slug: "elena-vance",
    stageName: "Midnight Glass",
    bio: "Critically acclaimed vocalist behind the platinum album Midnight Glass and debut dramatic lead in Nocturne in Gold.",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrAZcQDNSdY8EuBiE_a7JuMHxAeXiDlxHp3sQukSxG6xqmukM89qbWqBqomFNR7M0SOufhSVtIlS79TEYZ4NX1CbDhYNxRO3RzF_Lams1EqYOYgqmap453dYIEnvtTd5CX5HDL02XW12ERdAEMMfWH5uTiLO4WxhR7xffF5kriBu7338vN2gSKPOVcQ3KfGQY1UePL15tyqt90tKohsmhgmPT-mMkxadQgohOyEiadAmwAC-cCUPspRdfCP8Yw",
  },
  {
    fullName: "Marcus Thorne",
    slug: "marcus-thorne",
    stageName: "The Glass Meridian",
    bio: "Lead actor in the historical drama The Glass Meridian.",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrA4o3W3lnjlHGzqZILXd61AnGcqDLw9uVmdeb-W6P7ZyHoxFNzxurQEeO_5QwLNOxs5_527YkT70BjeTTuAzpsQIQT6b7weVJbCCBeirIPBmG3qRNxLyyUtW2xFhpq6DEYll7RTYa4OWULjgE_TOGqwSljrbb4czMHWy8Oe43FqwUVTVLOxQ62ilOurzdFY8HsnpFDaShUyWnmYVf_YVk_LzEhFlAyU6GXY2XtKwTb50EqlZnMGE0LGk_1NRiGs",
  },
  {
    fullName: "Aria Chen",
    slug: "aria-chen",
    stageName: "Harbor of Echoes",
    bio: "Aria Chen is an acclaimed actress and filmmaker whose dual performance as twin archivists in Harbor of Echoes earned international festival honors. Over a twelve-year career spanning independent cinema and stage productions, she has been recognized for understated emotional precision and disciplined craft.",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrAad2LCBam6lMCUrneGfkcG9IpVcC4o1v2fiasaxflUAj_Vso5G5rJg41d0W9weCeQUVCph9_1npdraVUjufezJ94MW98MnOFHe7y64rgLP6tlI0u4dIC7oQM0EmUa6nuXXNQHr7IGC4xdWigqJ2ey3gFiLNYlXkII4wdwori8JOMcy1Kv_9h_528rP6FSUnZwNokvcHjVbl_7Uvff0YDXwhpjIVftt9HJnXtuRKD8fV7HJ5wZsda5Jmg",
  },
  {
    fullName: "Julian Cross",
    slug: "julian-cross",
    stageName: "Nightwatch",
    bio: "Starring role in The Silent Quarter; breakthrough dramatic performance in Season Two of Nightwatch.",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrAG7GvRq1z2B4nR3Y_8WX2SEaCnzSufjBwvGrsjeC3bro5o5heC_4nSTALHl1oejS6zxJR4VZRbomk7mCgMkVgzyTd5PUp3btT87Xka3xoj8PpUWV1jmyWFYXs71gcmiPRAHWoPJ2MpkIKfQu0psmWvAfdye-56F7LIbGiueQ8P7Ixd4EEwWkVFTnCRSuLUAvpyBKDpSF54qO2gAz5iZ4URYGWxjfeV5Ocyc1gXC39MaxneOnX3JesP6T5EuEc",
  },
];

const CATEGORIES = [
  {
    name: "Best Film Performance",
    slug: "best-film-performance",
    description: "Honoring commanding leading performances in feature-length cinema.",
    displayOrder: 1,
  },
  {
    name: "Artist of the Year",
    slug: "artist-of-the-year",
    description: "Celebrating global touring, songwriting, and recording excellence.",
    displayOrder: 2,
  },
  {
    name: "Breakout Series Star",
    slug: "breakout-series-star",
    description: "Recognizing standout dramatic and comedic talent in episodic series.",
    displayOrder: 3,
  },
  {
    name: "Director of the Year",
    slug: "director-of-the-year",
    description: "Awarded to visionary filmmakers shaping contemporary cinema.",
    displayOrder: 4,
  },
  {
    name: "Cultural Impact Award",
    slug: "cultural-impact-award",
    description: "Recognizing philanthropy and humanitarian leadership in the arts.",
    displayOrder: 5,
  },
];

const VENDORS = [
  {
    vendor_code: "VND-LUM-001",
    name: "Luminary Ticket Desk",
    email: "tickets@luminarydesk.com",
    whatsapp: "+12125550148",
    is_active: true,
  },
  {
    vendor_code: "VND-APX-002",
    name: "Apex Gala Partners",
    email: "concierge@apexgalapartners.com",
    whatsapp: "+13105550192",
    is_active: true,
  },
  {
    vendor_code: "VND-MET-003",
    name: "Metro Cultural Concierge",
    email: "desk@metrocultural.org",
    whatsapp: "+14155550175",
    is_active: true,
  },
];

async function uploadImageFromUrl(imageUrl, storagePath) {
  const res = await fetch(imageUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${imageUrl}: ${res.status}`);
  }
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const buffer = Buffer.from(await res.arrayBuffer());

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const { error } = await db.storage.from("nominees").upload(storagePath, buffer, {
      contentType,
      upsert: true,
    });
    if (!error) return storagePath;
    if (attempt === 3) {
      throw new Error(`Storage upload failed for ${storagePath}: ${error.message}`);
    }
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
  return storagePath;
}

async function main() {
  // 1. Upsert Voting Event
  const { data: event, error: evErr } = await db
    .from("voting_events")
    .upsert(
      {
        title: "14th Annual Aurelia Awards — Honoring Excellence in Cinema, Music & Television",
        slug: "aurelia-awards-2026",
        description:
          "Cast your verified ballot for the 14th Annual Aurelia Awards. Public voting closes December 20, 2026 at 11:59 PM EST.",
        status: "open",
        voting_ends_at: "2026-12-21T04:59:00Z",
        results_published: false,
      },
      { onConflict: "slug" },
    )
    .select()
    .single();

  if (evErr) throw new Error(`Event upsert failed: ${evErr.message}`);
  console.log("Event ready:", event.id);

  // 2. Upsert Categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const { data, error } = await db
      .from("categories")
      .upsert(
        {
          event_id: event.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          display_order: cat.displayOrder,
          status: "published",
          is_active: true,
        },
        { onConflict: "event_id,slug" },
      )
      .select()
      .single();

    if (error) throw new Error(`Category upsert failed (${cat.slug}): ${error.message}`);
    categoryMap.set(cat.slug, data.id);
    console.log("Category ready:", cat.name);
  }

  // 3. Upload Celebrity Images & Upsert Celebrities
  const celebrityMap = new Map();
  for (const cel of CELEBRITIES) {
    const storagePath = `celebrities/${cel.slug}.jpg`;
    await uploadImageFromUrl(cel.imageUrl, storagePath);

    const { data, error } = await db
      .from("celebrities")
      .upsert(
        {
          full_name: cel.fullName,
          slug: cel.slug,
          stage_name: cel.stageName,
          bio: cel.bio,
          image_path: storagePath,
          status: "published",
          is_active: true,
        },
        { onConflict: "slug" },
      )
      .select()
      .single();

    if (error) throw new Error(`Celebrity upsert failed (${cel.slug}): ${error.message}`);
    celebrityMap.set(cel.slug, data.id);
    console.log("Celebrity + image ready:", cel.fullName, "->", storagePath);
  }

  // 4. Upsert Nominations
  const nominationLinks = [
    { categorySlug: "best-film-performance", celebritySlug: "marcus-thorne", desc: "Lead performance in The Glass Meridian" },
    { categorySlug: "best-film-performance", celebritySlug: "aria-chen", desc: "Harbor of Echoes (2026 Feature Film)" },
    { categorySlug: "best-film-performance", celebritySlug: "julian-cross", desc: "Starring role in The Silent Quarter" },
    { categorySlug: "best-film-performance", celebritySlug: "elena-vance", desc: "Debut dramatic lead in Nocturne in Gold" },
    { categorySlug: "artist-of-the-year", celebritySlug: "elena-vance", desc: "Platinum album Midnight Glass" },
    { categorySlug: "breakout-series-star", celebritySlug: "julian-cross", desc: "Season Two of Nightwatch" },
    { categorySlug: "director-of-the-year", celebritySlug: "aria-chen", desc: "Also nominated for Harbor of Echoes" },
  ];

  for (let i = 0; i < nominationLinks.length; i += 1) {
    const link = nominationLinks[i];
    const categoryId = categoryMap.get(link.categorySlug);
    const celebrityId = celebrityMap.get(link.celebritySlug);
    const { error } = await db.from("nominations").upsert(
      {
        event_id: event.id,
        category_id: categoryId,
        celebrity_id: celebrityId,
        description: link.desc,
        display_order: i + 1,
        status: "published",
        is_active: true,
      },
      { onConflict: "category_id,celebrity_id" },
    );
    if (error) throw new Error(`Nomination upsert failed: ${error.message}`);
  }
  console.log("Nominations ready:", nominationLinks.length);

  // 5. Upsert Vendors
  for (const v of VENDORS) {
    const { error } = await db
      .from("vendors")
      .upsert(v, { onConflict: "vendor_code" });
    if (error) throw new Error(`Vendor upsert failed (${v.vendor_code}): ${error.message}`);
    console.log("Vendor ready:", v.name);
  }

  console.log("Stitch data population complete!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
