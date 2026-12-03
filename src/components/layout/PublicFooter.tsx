import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-[#0E0E11] py-10 text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-4 md:flex-row md:px-6">
        <p className="font-serif text-base font-semibold text-foreground">
          Aurelia Awards — Celebrity Voting &amp; Awards Platform
        </p>
        <div className="flex items-center gap-6">
          <Link href="/categories" className="hover:text-primary">
            Categories
          </Link>
          <Link href="/link-voter-id" className="hover:text-primary">
            Link Voter ID
          </Link>
          <Link href="/results" className="hover:text-primary">
            Official Results
          </Link>
        </div>
      </div>
    </footer>
  );
}
