"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, LogOut, Bell, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminHeaderProps {
  adminEmail: string;
  onMenuClick: () => void;
}

export function AdminHeader({ adminEmail, onMenuClick }: AdminHeaderProps) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Open menu"
          onClick={onMenuClick}
          className="rounded-md border border-border p-2 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm sm:flex">
          {segments.map((seg, idx) => {
            const href = `/${segments.slice(0, idx + 1).join("/")}`;
            const label = seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
            return (
              <span key={href} className="flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
                <Link
                  href={href}
                  className={
                    idx === segments.length - 1
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }
                >
                  {label}
                </Link>
              </span>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/admin"
          aria-label="Recent audit activity"
          className="rounded-md border border-border p-2 text-muted-foreground hover:text-foreground"
        >
          <Bell className="h-4 w-4" />
        </Link>
        <span className="hidden text-xs font-medium text-muted-foreground md:inline">
          {adminEmail}
        </span>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </Button>
      </div>
    </header>
  );
}
