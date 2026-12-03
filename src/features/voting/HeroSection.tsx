import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface HeroSectionProps {
  eventTitle: string;
  eventStatus: "draft" | "open" | "closed";
  voterIdPriceCents: number;
}

export function HeroSection({ eventTitle, eventStatus, voterIdPriceCents }: HeroSectionProps) {
  const formattedPrice = `$${(voterIdPriceCents / 100).toFixed(2)} USD`;

  return (
    <section className="border-b border-border bg-gradient-to-b from-[#1B1B1E] to-[#131316] py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-4 text-center md:px-6">
        <Badge variant={eventStatus === "open" ? "default" : "outline"} className="mb-4 uppercase tracking-widest">
          {eventStatus === "open" ? "Official Ballot Open" : eventStatus === "closed" ? "Voting Closed" : "Upcoming Awards"}
        </Badge>
        <h1 className="font-serif text-3xl font-bold leading-tight text-foreground md:text-5xl">
          {eventTitle}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
          Cast one verified official vote per award category. Obtain your verified Voter ID ({formattedPrice}) through an authorized vendor before voting.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/categories">
            <Button size="lg" className="w-full sm:w-auto">
              Cast Official Vote
            </Button>
          </Link>
          <Link href="/link-voter-id">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Link Voter ID
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
