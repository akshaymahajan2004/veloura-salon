"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  CalendarDays,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Scissors,
  Settings,
  SlidersHorizontal,
  Users,
  X,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface AdminShellProps {
  salonName: string;
  adminName: string;
  adminRole: string;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/admin/calendar", label: "Calendar", icon: Calendar },
  { href: "/admin/services", label: "Services", icon: Scissors },
  { href: "/admin/stylists", label: "Artists & Schedules", icon: Users },
  { href: "/admin/gallery", label: "Gallery", icon: ImageIcon },
  { href: "/admin/transformations", label: "Transformations", icon: SlidersHorizontal },
  { href: "/admin/blog", label: "Journal", icon: FileText },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote },
  { href: "/admin/settings", label: "Settings & Email", icon: Settings },
];

export function AdminShell({ salonName, adminName, adminRole, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const navContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div className="space-y-8">
        <div>
          <span className="eyebrow-label block">Studio Desk</span>
          <p className="font-display text-2xl tracking-[0.16em] uppercase text-[#F1EDE5] mt-1">
            {salonName}
          </p>
        </div>

        <nav aria-label="Admin Navigation" className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 text-xs uppercase tracking-[0.14em] rounded-[2px] transition-colors",
                  active
                    ? "bg-[#C87940] text-[#0A0A0C] font-semibold"
                    : "text-[#A5A1A0] hover:bg-white/[0.05] hover:text-[#F1EDE5]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-6 border-t border-white/10 space-y-3">
        <div>
          <p className="text-xs font-medium text-[#F1EDE5]">{adminName}</p>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#C6A574]">{adminRole}</p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#A5A1A0] hover:text-[#F1EDE5]"
          >
            <span>Public Site</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#E57B79] hover:text-[#F89997] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F1EDE5] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/12 bg-[#141418] sticky top-0 h-screen overflow-y-auto">
        {navContent}
      </aside>

      {/* Mobile Top Bar & Drawer */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-white/12 bg-[#141418] sticky top-0 z-30">
          <span className="font-display text-xl tracking-[0.16em] uppercase text-[#F1EDE5]">
            {salonName} Desk
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label="Toggle admin menu"
            className="h-9 w-9 border border-white/15 flex items-center justify-center text-[#F1EDE5]"
          >
            {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </header>

        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="w-72 bg-[#141418] border-r border-white/15 h-full overflow-y-auto">
              {navContent}
            </div>
            <div
              className="flex-1 bg-black/75"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
          </div>
        )}

        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
