"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

const nav = [
  { href: "/portfolio", label: "Portfolio", icon: "▣" },
  { href: "/dashboard", label: "Dashboard", icon: "◫" },
  { href: "/data-integration", label: "Data Integration", icon: "⇅" },
  { href: "/evaluation", label: "Evaluation", icon: "◎" },
  { href: "/results", label: "Results", icon: "★" },
  { href: "/admin", label: "Admin", icon: "◉" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-[240px] bg-[var(--bg-elevated)] border-r border-[var(--border)] flex flex-col z-20 no-print">
      <div className="px-5 py-5 border-b border-[var(--border)]">
        <Link href="/portfolio" className="flex items-center gap-2.5 group">
          <Logo />
          <div>
            <div className="text-[15px] font-semibold tracking-tight">Vigilant</div>
            <div className="text-[10px] text-[var(--text-dim)] mono uppercase tracking-wider">
              Supply Chain Risk
            </div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map((item) => {
          const active =
            item.href === "/portfolio"
              ? pathname === "/portfolio" || pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-[13px] transition-colors ${
                active
                  ? "bg-[var(--bg-hover)] text-[var(--text)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]"
              }`}
            >
              <span className="text-[14px] w-4 text-center">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--info)] flex items-center justify-center text-[11px] font-bold text-black">
            Y
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-medium truncate">Yash</div>
            <div className="text-[10px] text-[var(--text-dim)] mono truncate">ADMIN · ANALYST</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
