"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import LogoutButton from "@/components/logout-button";
import { useState } from "react";
import { useTheme, type Appearance, type Accent } from "@/components/theme-provider";

const navigation = [
  { href: "/", label: "Overview", icon: "overview" },
  { href: "/notes", label: "My notes", icon: "notes" },
  { href: "/tasks", label: "My tasks", icon: "tasks" },
  { href: "/assistant", label: "Assistant", icon: "assistant" },
];

function NavIcon({ name }: { name: string }) {
  const common = {
    width: 21,
    height: 21,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  return (
    <svg {...common}>
      {name === "overview" && (
        <>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </>
      )}
      {name === "notes" && (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h8" />
        </>
      )}
      {name === "tasks" && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="m8 12 2.5 2.5L16.5 9" />
        </>
      )}
      {name === "assistant" && (
        <>
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
          <path d="m5.64 5.64 1.42 1.42m9.88 9.88 1.42 1.42m0-12.72-1.42 1.42m-9.88 9.88-1.42 1.42" />
          <circle cx="12" cy="12" r="5" />
          <path d="M10 12h4m-2-2v4" />
        </>
      )}
    </svg>
  );
}

function NavigationLinks({
  pathname,
  compact = false,
}: {
  pathname: string;
  compact?: boolean;
}) {
  return (
    <>
      {navigation.map((item) => {
        const active = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            aria-label={item.label}
            title={compact ? item.label : undefined}
            className={`group relative flex items-center rounded-xl transition-all duration-200 ${
              compact
                ? "h-12 w-12 justify-center"
                : "gap-3 px-3.5 py-3 text-[13px] font-medium"
            } ${
              active
                ? "bg-violet-500/15 text-white"
                : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
            }`}
          >
            <span className={active ? "text-violet-300" : "text-slate-500 group-hover:text-slate-300"}>
              <NavIcon name={item.icon} />
            </span>
            {!compact && <span>{item.label}</span>}
            {active && !compact && (
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
            )}
            {active && compact && (
              <span className="absolute -right-1 h-2 w-2 rounded-full bg-violet-400" />
            )}
          </Link>
        );
      })}
    </>
  );
}

export default function AppShell({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const pathname = usePathname();
  const { appearance, accent, setAppearance, setAccent } = useTheme();
  const [themeOpen, setThemeOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      {/* Full desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-white/[0.06] bg-[#111326] px-5 py-7 xl:flex">
        <Link href="/" className="flex items-center gap-3 px-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-gradient-to-br from-violet-400 to-indigo-600 text-xl font-bold text-white shadow-lg shadow-violet-950/40">
            N
          </span>
          <span>
            <span className="block text-[15px] font-bold tracking-tight text-white">
              Ndosi Assistant
            </span>
            <span className="mt-1 block text-[9px] font-semibold tracking-[0.2em] text-slate-500">
              PERSONAL AI WORKSPACE
            </span>
          </span>
        </Link>

        <div className="mt-12">
          <p className="mb-4 px-3 text-[10px] font-bold tracking-[0.18em] text-slate-500">
            WORKSPACE
          </p>
          <nav className="space-y-1.5">
            <NavigationLinks pathname={pathname} />
          </nav>
        </div>

        <div className="mt-auto">
          <div className="mb-6 rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/[0.13] to-indigo-500/[0.06] p-4">
            <p className="text-xs font-semibold text-white">
              AI-powered workflow
            </p>
            <p className="mt-2 text-[11px] leading-[1.7] text-slate-400">
              Turn messy notes into clear summaries, decisions and meaningful action.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="text-[10px] text-slate-400">Workspace ready</span>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-white/[0.07] pt-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-400/10 text-sm font-bold text-violet-200">
              N
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-200">Personal workspace</p>
              <p className="mt-1 text-[10px] text-slate-500">Private account</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* Compact tablet icon rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col items-center border-r border-white/[0.06] bg-[#111326] py-6 md:flex xl:hidden">
        <Link
          href="/"
          aria-label="Ndosi Assistant home"
          className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-gradient-to-br from-violet-400 to-indigo-600 text-xl font-bold text-white shadow-lg shadow-violet-950/40"
        >
          N
        </Link>

        <nav className="mt-12 flex flex-col items-center gap-3">
          <NavigationLinks pathname={pathname} compact />
        </nav>

        <div className="mt-auto flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-sm font-bold text-violet-200">
          N
        </div>
      </aside>

      {/* Main workspace */}
      <div className="min-w-0 md:ml-[76px] xl:ml-[272px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur-2xl">
          <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="min-w-0">
              <p className="hidden text-[10px] font-semibold tracking-[0.12em] text-slate-400 sm:block">
                YOUR WORKSPACE
                <span className="mx-2 text-slate-300">/</span>
                <span className="text-violet-600">{title.toUpperCase()}</span>
              </p>
              <div className="flex items-center gap-2 sm:mt-1.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white sm:hidden">
                  N
                </span>
                <h1 className="truncate text-base font-bold tracking-tight text-[#17192e] sm:text-lg">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-2 lg:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-medium text-slate-500">
                  Workspace active
                </span>
              </div>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setThemeOpen((open) => !open)}
                  aria-expanded={themeOpen}
                  aria-controls="theme-settings"
                  aria-label="Open appearance and personalisation settings"
                  title="Appearance and personalisation"
                  className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <circle cx="12" cy="12" r="3.5" />
                    <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                  </svg>
                  <span className="hidden sm:inline">Appearance</span>
                </button>

                {themeOpen && (
                  <div
                    id="theme-settings"
                    className="absolute right-0 top-12 z-50 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">Personalise workspace</h2>
                      <button
                        type="button"
                        onClick={() => setThemeOpen(false)}
                        aria-label="Close appearance settings"
                        className="rounded-lg px-2 py-1 text-lg text-slate-400 hover:bg-slate-100"
                      >
                        ×
                      </button>
                    </div>

                    <p className="mt-4 text-xs font-semibold text-slate-500">APPEARANCE</p>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {([
                        ["light", "Light", "☀"],
                        ["dark", "Dark", "☾"],
                        ["system", "System", "◐"],
                      ] as const).map(([value, label, icon]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={appearance === value}
                          onClick={() => setAppearance(value as Appearance)}
                          className={`rounded-xl border px-2 py-3 text-xs font-semibold transition ${
                            appearance === value
                              ? "border-violet-500 bg-violet-50 text-violet-700"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <span className="mb-1 block text-lg" aria-hidden="true">{icon}</span>
                          {label}
                        </button>
                      ))}
                    </div>

                    <p className="mt-5 text-xs font-semibold text-slate-500">ACCENT COLOUR</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      {([
                        ["violet", "#7765e9", "Violet"],
                        ["blue", "#3478e5", "Blue"],
                        ["emerald", "#159b72", "Emerald"],
                        ["rose", "#e05278", "Rose"],
                        ["amber", "#d68a20", "Amber"],
                      ] as const).map(([value, colour, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setAccent(value as Accent)}
                          aria-label={`${label} accent colour`}
                          aria-pressed={accent === value}
                          title={label}
                          className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                            accent === value ? "border-slate-900 scale-110" : "border-transparent hover:scale-110"
                          }`}
                        >
                          <span className="h-6 w-6 rounded-full" style={{ backgroundColor: colour }} />
                        </button>
                      ))}
                    </div>
                    <p className="mt-4 text-[11px] leading-5 text-slate-400">
                      Your preferences are saved in this browser and apply throughout your workspace.
                    </p>
                  </div>
                )}
              </div>
              <span className="hidden h-9 w-9 items-center justify-center rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 text-sm font-bold text-violet-700 sm:flex">
                N
              </span>
              <div className="xl:hidden">
                <LogoutButton />
              </div>
            </div>
          </div>

          {/* Mobile navigation */}
          <nav className="grid grid-cols-4 gap-1 border-t border-slate-100 px-2 py-2 md:hidden">
            {navigation.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-1.5 py-2.5 text-[11px] font-semibold transition sm:gap-2 sm:text-xs ${
                    active
                      ? "bg-violet-50 text-violet-700"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <NavIcon name={item.icon} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
