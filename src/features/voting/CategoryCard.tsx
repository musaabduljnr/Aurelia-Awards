import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CategoryCardProps {
  id: string;
  name: string;
  description: string | null;
  nomineeCount: number;
  votingOpen: boolean;
}

export function CategoryCard({ id, name, description, nomineeCount, votingOpen }: CategoryCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary/60">
      <div>
        <div className="flex items-center justify-between gap-2">
          <Badge variant={votingOpen ? "success" : "outline"}>
            {votingOpen ? "Ballot Open" : "Closed"}
          </Badge>
          <span className="tabular-nums-mono text-xs text-muted-foreground">
            {nomineeCount} {nomineeCount === 1 ? "Nominee" : "Nominees"}
          </span>
        </div>
        <h2 className="mt-4 font-serif text-xl font-semibold text-foreground">{name}</h2>
        {description && (
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{description}</p>
        )}
      </div>

      <div className="mt-6">
        <Link href={`/categories/${id}`}>
          <Button variant="outline" className="w-full justify-between">
            View Nominees
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </article>
  );
}
