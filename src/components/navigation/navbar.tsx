"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { EDITORIAL_EASE } from "@/components/animations/motion-primitives";

interface NavbarProps {
  salonName: string;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/#story", label: "The Studio" },
  { href: "/stylists", label: "Our Artists" },
  { href: "/gallery", label: "Gallery" },
  { href: "/journal", label: "Journal" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ salonName }: NavbarProps) {
  const pathname = usePathname();
  const shouldReduce = useReducedMotion();
  const [scrolled, setScrolled] = React.useState(false);
  const [openForPath, setOpenForPath] = React.useState<string | null>(null);
  const mobileOpen = openForPath === pathname;

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenForPath(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const isHome = pathname === "/";

  return (
    <>
      <header
        className={cn(
          "fixed top-0 inset-x-0 z-40 transition-all duration-300",
          scrolled || !isHome || mobileOpen
            ? "bg-[#0A0A0C]/88 backdrop-blur-md border-b border-white/10 py-3.5"
            : "bg-gradient-to-b from-[#0A0A0C]/75 to-transparent py-5"
        )}
      >
        <div className="editorial-container flex items-center justify-between gap-6">
          <Link
            href="/"
            className="group flex items-center gap-3 focus-visible:outline-[#C87940]"
            aria-label={`${salonName} Home`}
          >
            <span className="h-2 w-2 rounded-full bg-[#C87940] transition-transform duration-300 group-hover:scale-125" />
            <span className="font-display text-2xl sm:text-[26px] tracking-[0.22em] uppercase text-[#F1EDE5] font-normal">
              {salonName}
            </span>
          </Link>

          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : item.href.startsWith("/#")
                    ? false
                    : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative py-1 text-[12px] uppercase tracking-[0.18em] transition-colors duration-200",
                    active ? "text-[#F1EDE5]" : "text-[#A5A1A0] hover:text-[#F1EDE5]"
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "absolute left-0 right-0 -bottom-0.5 h-[1px] bg-[#C87940] origin-left transition-transform duration-300",
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/booking"
              className="hidden sm:inline-flex items-center gap-2 bg-[#C87940] text-[#0A0A0C] hover:bg-[#D88A50] px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] font-semibold rounded-[2px] transition-colors duration-200"
            >
              <span>Book Appointment</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => setOpenForPath((prev) => (prev === pathname ? null : pathname))}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="lg:hidden h-10 w-10 inline-flex flex-col items-center justify-center gap-1.5 border border-white/15 bg-[#141418]/80 text-[#F1EDE5] cursor-pointer"
            >
              <span
                className={cn(
                  "h-[1px] w-5 bg-[#F1EDE5] transition-transform duration-300",
                  mobileOpen && "translate-y-[3.5px] rotate-45"
                )}
              />
              <span
                className={cn(
                  "h-[1px] w-5 bg-[#F1EDE5] transition-transform duration-300",
                  mobileOpen && "-translate-y-[3.5px] -rotate-45"
                )}
              />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-30 bg-[#0A0A0C]/98 backdrop-blur-xl pt-24 pb-10 px-6 flex flex-col justify-between lg:hidden overflow-y-auto"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-2 mt-4">
              {NAV_LINKS.map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={shouldReduce ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + idx * 0.04, duration: 0.4, ease: EDITORIAL_EASE }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setOpenForPath(null)}
                    className="flex items-center justify-between py-3.5 border-b border-white/10 font-display text-3xl text-[#F1EDE5] hover:text-[#C87940] transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-5 w-5 text-[#C6A574]" aria-hidden="true" />
                  </Link>
                </motion.div>
              ))}
            </nav>

            <div className="pt-8 space-y-4">
              <Link
                href="/booking"
                onClick={() => setOpenForPath(null)}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#C87940] text-[#0A0A0C] py-4 text-xs uppercase tracking-[0.18em] font-semibold rounded-[2px]"
              >
                Book Your Appointment
              </Link>
              <p className="text-xs text-[#A5A1A0] text-center">
                {salonName} — Bespoke Hair & Grooming Atelier
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
