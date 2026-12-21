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

function NavIcon({ id, active }: { id: NavSection; active: boolean }) {
  const common = `w-[15px] h-[15px] shrink-0 transition-colors ${
    active ? "text-accent" : "text-secondary"
  }`;
  switch (id) {
    case "studio":
      return (
        <svg className={common} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="2.25" />
          <path d="M5.25 6h5.5M5.25 8.5h5.5M5.25 11h3.25" strokeLinecap="round" />
        </svg>
      );
    case "history":
      return (
        <svg className={common} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="5.75" />
          <path d="M8 4.75V8l2.25 1.35" strokeLinecap="round" strokeLinejoin="round" />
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
          <circle cx="8" cy="8" r="2.2" />
          <path
            d="M8 1.8v1.45M8 12.75v1.45M1.8 8h1.45M12.75 8h1.45M3.62 3.62l1.02 1.02M11.36 11.36l1.02 1.02M12.38 3.62l-1.02 1.02M4.64 11.36l-1.02 1.02"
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
      {/* Mobile compact navigation bar */}
      <header
        className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 h-12 border-b bg-sidebar"
        style={{ borderColor: "var(--hairline-separator)" }}
      >
        <button
          type="button"
          onClick={() => handleSelect("studio")}
          className="apple-focus rounded-md px-1 py-0.5 text-[15px] font-semibold tracking-tight text-primary"
        >
          Prompt Studio
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-primary hover:bg-[var(--hover-bg)] transition-colors"
        >
          <span>{NAV_ITEMS.find((item) => item.id === activeSection)?.label}</span>
          <svg
            className={`w-3.5 h-3.5 text-secondary transition-transform duration-150 ${
              mobileMenuOpen ? "rotate-180" : ""
            }`}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </header>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-b px-3 py-2 bg-sidebar transition-all duration-150"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              const count = getCount(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`apple-focus w-full flex items-center justify-between rounded-md px-3 py-2 text-[14px] transition-colors duration-150 ${
                      isActive
                        ? "bg-[var(--nav-selected-bg)] font-semibold text-primary"
                        : "font-normal text-secondary hover:text-primary hover:bg-[var(--hover-bg)]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <NavIcon id={item.id} active={isActive} />
                      <span>{item.label}</span>
                    </span>
                    {count !== null && (
                      <span className="text-[12px] font-normal text-tertiary tabular-nums">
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

      {/* Desktop macOS-style sidebar (228px) */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-[228px] md:shrink-0 md:flex-col border-r bg-sidebar select-none"
        style={{ borderColor: "var(--hairline-separator)" }}
      >
        <div
          className="h-12 px-4 flex items-center border-b shrink-0"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <button
            type="button"
            onClick={() => handleSelect("studio")}
            className="apple-focus rounded-md text-left text-[14.5px] font-semibold tracking-tight text-primary"
          >
            Prompt Studio
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const count = getCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`apple-focus w-full flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13.5px] transition-colors duration-150 ${
                  isActive
                    ? "bg-[var(--nav-selected-bg)] font-semibold text-primary"
                    : "font-normal text-secondary hover:text-primary hover:bg-[var(--hover-bg)]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <NavIcon id={item.id} active={isActive} />
                  <span>{item.label}</span>
                </span>
                {count !== null && (
                  <span className="text-[12px] font-normal text-tertiary tabular-nums">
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
