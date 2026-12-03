"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Award,
  Store,
  KeyRound,
  CreditCard,
  BarChart3,
  Vote,
  Trophy,
  Calendar,
  Settings,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/fundraising", label: "Fundraising", icon: BarChart3 },
    ],
  },
  {
    label: "Awards & Ballots",
    items: [
      { href: "/admin/events", label: "Voting Events", icon: Calendar },
      { href: "/admin/categories", label: "Categories", icon: FolderKanban },
      { href: "/admin/celebrities", label: "Celebrities", icon: Users },
      { href: "/admin/nominations", label: "Nominations", icon: Award },
      { href: "/admin/votes", label: "Votes", icon: Vote },
      { href: "/admin/results", label: "Results", icon: Trophy },
    ],
  },
  {
    label: "Voters & Finance",
    items: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/vendors", label: "Vendors", icon: Store },
      { href: "/admin/voter-ids", label: "Voter IDs", icon: KeyRound },
      { href: "/admin/payments", label: "Payments", icon: CreditCard },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

interface AdminSidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export function AdminSidebar({ mobileOpen, onClose }: AdminSidebarProps) {
  const pathname = usePathname();

  const navContent = (
    <div className="flex h-full flex-col border-r border-border bg-[#F6F2F7] text-foreground">
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link href="/admin" className="font-serif text-lg font-bold text-[#1B1B1E]">
          Aurelia Admin
        </Link>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="rounded-md p-1 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              {group.label}
            </p>
            <div className="mt-2 space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "border-l-2 border-[#775A00] bg-white text-[#775A00] shadow-sm"
                        : "text-foreground/80 hover:bg-[#E4E1E6]/60",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={onClose} />
          <aside className="relative z-10 w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}
    </>
  );
}
