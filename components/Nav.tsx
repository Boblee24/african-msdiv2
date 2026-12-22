"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/map", label: "Chart" },
  { href: "/submit", label: "Ingestion" },
  { href: "/architecture", label: "Architecture" },
];

export default function Nav() {
  const path = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-[1000]">
      <nav aria-label="Main" className="relative z-10 flex h-14 items-center gap-2 bg-foam px-4 sm:px-6">
        <Link href="/" className="mr-auto flex items-center gap-2 text-[19px] font-black italic text-ink">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M2 11q4.7-6 9.3 0t9.3 0 9.4 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            <path d="M16 12v11" stroke="currentColor" strokeWidth="2.4" />
            <circle cx="16" cy="25" r="4" className="fill-magenta" />
          </svg>
          <span><span className="hidden sm:inline">African </span>MSDI</span>
        </Link>
        {LINKS.map((link) => {
          const active = path === link.href;
          return (
            <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className="nav-link">
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="wave-edge wave-down text-foam" aria-hidden="true" />
    </header>
  );
}
