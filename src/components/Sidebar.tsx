"use client";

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
  const common = "w-[18px] h-[18px] shrink-0";
  switch (id) {
    case "studio":
      return (
        <svg className={common} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path
            d="M3.5 9.25L10 3.75l6.5 5.5v6.5a1.25 1.25 0 0 1-1.25 1.25h-10.5A1.25 1.25 0 0 1 3.5 15.75v-6.5z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7.75 17v-4.5h4.5V17" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "history":
      return (
        <svg className={common} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="10" cy="10" r="6.75" />
          <path d="M10 6.25V10l2.6 1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "favorites":
      return (
        <svg className={common} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path
            d="M6 3.5h8a1.25 1.25 0 0 1 1.25 1.25v11.75L10 13.25l-5.25 3.25V4.75A1.25 1.25 0 0 1 6 3.5z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "settings":
      return (
        <svg className={common} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="10" cy="10" r="2.6" />
          <path
            d="M10 2.75v1.6M10 15.65v1.6M2.75 10h1.6M15.65 10h1.6M4.87 4.87l1.13 1.13M14 14l1.13 1.13M15.13 4.87 14 6M6 14l-1.13 1.13"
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
  const getCount = (id: NavSection): number => {
    if (id === "history") return historyCount;
    if (id === "favorites") return favoritesCount;
    return 0;
  };

  return (
    <>
      {/* Desktop: four separate floating circular buttons on the left */}
      <nav
        aria-label="Primary navigation"
        className="hidden md:flex fixed left-5 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          const count = getCount(item.id);
          return (
            <div key={item.id} className="relative group">
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`apple-focus relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${
                  isActive
                    ? "shadow-lg border border-transparent"
                    : "glass-circle text-primary hover:scale-105"
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: "var(--nav-active-bg)",
                        color: "var(--nav-active-fg)",
                      }
                    : undefined
                }
              >
                <NavIcon id={item.id} />
                {count > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-semibold leading-[17px] text-center tabular-nums"
                    style={{
                      backgroundColor: isActive ? "var(--accent-color)" : "var(--label-primary)",
                      color: "#faf7f2",
                    }}
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>

              {/* Subtle floating tooltip */}
              <span
                role="tooltip"
                className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-medium opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 glass-bar text-primary"
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </nav>

      {/* Mobile: four separate floating circles in a compact bottom arrangement */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3.5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          const count = getCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={`apple-focus pointer-events-auto cursor-pointer touch-manipulation select-none relative flex h-12 w-12 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 ${
                isActive
                  ? "shadow-lg border border-transparent"
                  : "glass-circle text-primary"
              }`}
              style={
                isActive
                  ? {
                      backgroundColor: "var(--nav-active-bg)",
                      color: "var(--nav-active-fg)",
                    }
                  : undefined
              }
            >
              <NavIcon id={item.id} />
              {count > 0 && (
                <span
                  className="pointer-events-none absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-semibold leading-[16px] text-center tabular-nums"
                  style={{
                    backgroundColor: isActive ? "var(--accent-color)" : "var(--label-primary)",
                    color: "#faf7f2",
                  }}
                >
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
