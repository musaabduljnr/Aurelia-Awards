import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CelebrityProfileProps {
  fullName: string;
  stageName: string | null;
  bio: string | null;
  imageUrl: string | null;
  nominations: {
    nominationId: string;
    categoryId: string;
    categoryName: string;
  }[];
}

export function CelebrityProfile({
  fullName,
  stageName,
  bio,
  imageUrl,
  nominations,
}: CelebrityProfileProps) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
      <Link href="/categories" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Categories
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-border bg-[#1B1B1E]">
          {imageUrl ? (
            <img src={imageUrl} alt={fullName} className="h-full max-h-[500px] w-full object-cover" />
          ) : (
            <div className="flex h-80 items-center justify-center font-serif text-5xl text-muted-foreground">
              {fullName.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center">
          <Badge className="w-fit uppercase tracking-widest">Official Nominee</Badge>
          <h1 className="mt-3 font-serif text-3xl font-bold text-foreground md:text-4xl">
            {fullName}
          </h1>
          {stageName && (
            <p className="mt-1 text-sm font-semibold uppercase tracking-wider text-primary">
              {stageName}
            </p>
          )}
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {bio ?? "Official nominee for the 2026 Aurelia Awards."}
          </p>

          <div className="mt-8 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Nominated Categories
            </h2>
            {nominations.map((nom) => (
              <div
                key={nom.nominationId}
                className="flex items-center justify-between rounded-md border border-border bg-card p-4"
              >
                <div>
                  <p className="font-semibold text-foreground">{nom.categoryName}</p>
                  <p className="tabular-nums-mono text-xs text-muted-foreground">
                    Ref: {nom.nominationId.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <Link href={`/categories/${nom.categoryId}`}>
                  <Button size="sm">Vote in Category</Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
