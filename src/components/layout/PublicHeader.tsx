"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Menu, X, ShieldCheck, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PublicHeaderProps {
  userEmail?: string | null;
  voterIdPrefix?: string | null;
  voterIdStatus?: string | null;
}

export function PublicHeader({ userEmail, voterIdPrefix, voterIdStatus }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-[#0E0E11]/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 text-primary">
          <Award className="h-5 w-5" />
          <span className="font-serif text-lg font-bold tracking-wide text-foreground">
            Aurelia Awards
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
          <Link href="/categories" className="text-foreground/85 hover:text-primary">
            Categories
          </Link>
          <Link href="/link-voter-id" className="text-foreground/85 hover:text-primary">
            Link Voter ID
          </Link>
          <Link href="/results" className="text-foreground/85 hover:text-primary">
            Results
          </Link>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {voterIdPrefix && voterIdStatus === "active" && (
            <Badge variant="success" className="tabular-nums-mono gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              {voterIdPrefix}
            </Badge>
          )}
          {userEmail ? (
            <div className="flex items-center gap-2">
              <Link href="/profile" className="text-xs font-semibold text-foreground/85 hover:text-primary">
                Profile
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Register</Button>
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-border bg-[#0E0E11] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm font-semibold">
            <Link href="/categories" onClick={() => setMobileOpen(false)}>
              Categories
            </Link>
            <Link href="/link-voter-id" onClick={() => setMobileOpen(false)}>
              Link Voter ID
            </Link>
            <Link href="/results" onClick={() => setMobileOpen(false)}>
              Results
            </Link>
            {userEmail ? (
              <Button variant="outline" size="sm" onClick={handleLogout} className="mt-2 w-full">
                Sign Out ({userEmail})
              </Button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button size="sm" className="w-full">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
