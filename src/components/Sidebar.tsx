"use client";

import { useState } from "react";
import type { NavSection } from "@/types/prompt";

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  historyCount: number;
  favoritesCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
}> = [
  { id: "studio", label: "Prompt Studio" },
  { id: "history", label: "History" },
  { id: "favorites", label: "Favorites" },
  { id: "settings", label: "Settings" },
];

function NavIcon({ id }: { id: NavSection }) {
  const common = "w-4 h-4 shrink-0";
  switch (id) {
    case "studio":
      return (
        <svg className={common} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="2.5" />
          <path d="M5.25 6h5.5M5.25 8.5h5.5M5.25 11h3.5" strokeLinecap="round" />
        </svg>
      );
    case "history":
      return (
        <svg className={common} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="5.75" />
          <path d="M8 4.75V8l2.25 1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "favorites":
      return (
        <svg className={common} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path
            d="M8 2.25l1.75 3.55 3.92.57-2.83 2.76.67 3.9L8 11.18l-3.51 1.85.67-3.9-2.83-2.76 3.92-.57L8 2.25z"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "settings":
      return (
        <svg className={common} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="2.25" />
          <path
            d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.58 3.58l1.06 1.06M11.36 11.36l1.06 1.06M12.42 3.58l-1.06 1.06M4.64 11.36l-1.06 1.06"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

export function Sidebar({
  activeSection,
  onSelect,
  historyCount,
  favoritesCount,
}: SidebarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getCount = (id: NavSection): number | null => {
    if (id === "history" && historyCount > 0) return historyCount;
    if (id === "favorites" && favoritesCount > 0) return favoritesCount;
    return null;
  };

  const handleSelect = (section: NavSection) => {
    onSelect(section);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Mobile compact header */}
      <header
        className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b bg-[var(--bg-sidebar)]"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <span className="text-[15px] font-semibold tracking-tight text-primary">
          Prompt Studio
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="apple-focus inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-primary hover:bg-[var(--bg-surface-secondary)] transition-colors"
        >
          <span>{NAV_ITEMS.find((item) => item.id === activeSection)?.label}</span>
          <svg
            className={`w-4 h-4 text-secondary transition-transform ${
              mobileMenuOpen ? "rotate-180" : ""
            }`}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </header>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-b px-3 py-2 bg-[var(--bg-sidebar)]"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              const count = getCount(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`apple-focus w-full flex items-center justify-between rounded-lg px-3 py-2 text-[14px] transition-colors ${
                      isActive
                        ? "bg-[var(--bg-surface-secondary)] font-medium text-primary"
                        : "text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)]/60"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <NavIcon id={item.id} />
                      <span>{item.label}</span>
                    </span>
                    {count !== null && (
                      <span className="text-[12px] text-tertiary tabular-nums">
                        {count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {/* Desktop understated sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-56 md:shrink-0 md:flex-col border-r bg-[var(--bg-sidebar)] px-3 py-6"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const count = getCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`apple-focus w-full flex items-center justify-between rounded-lg px-3 py-2 text-[14px] transition-colors ${
                  isActive
                    ? "bg-[var(--bg-surface-secondary)] font-medium text-primary"
                    : "text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)]/60"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <NavIcon id={item.id} />
                  <span>{item.label}</span>
                </span>
                {count !== null && (
                  <span className="text-[12px] text-tertiary tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
