"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import LogoutButton from "@/components/logout-button";

const navigation = [
  { href: "/", label: "Overview", icon: "▦" },
  { href: "/notes", label: "My notes", icon: "▤" },
  { href: "/tasks", label: "My tasks", icon: "✓" },
];

export default function AppShell({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#f6f7fb] lg:flex">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-[#17182b] px-6 py-7 lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500 text-lg font-bold text-white">
            N
          </span>
          <span>
            <span className="block text-[15px] font-semibold text-white">
              Ndosi Assistant
            </span>
            <span className="mt-1 block text-[9px] font-semibold tracking-[0.2em] text-slate-400">
              PERSONAL WORKSPACE
            </span>
          </span>
        </Link>

        <div className="mt-12">
          <p className="mb-4 px-3 text-[10px] font-bold tracking-[0.2em] text-slate-500">
            WORKSPACE
          </p>
          <nav className="space-y-1.5">
            {navigation.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-violet-500/15 text-white"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="w-5 text-center text-base">{item.icon}</span>
                  {item.label}
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto">
          <div className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-sm font-semibold text-white">Your AI workspace</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              Turn unstructured notes into clear, meaningful action.
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-5">
            <div>
              <p className="text-xs font-semibold text-white">Your workspace</p>
              <p className="mt-1 text-[11px] text-slate-400">Personal account</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:ml-[264px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="flex h-[76px] items-center justify-between px-5 sm:px-8 lg:px-10">
            <div>
              <p className="text-[11px] font-medium text-slate-400">
                Ndosi Assistant / Workspace
              </p>
              <h1 className="mt-1 text-sm font-semibold text-slate-800">
                {title}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-xs font-medium text-slate-500 sm:block">
                Personal workspace
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-100 bg-violet-50 text-sm font-bold text-violet-700">
                N
              </span>
              <div className="lg:hidden">
                <LogoutButton />
              </div>
            </div>
          </div>

          <nav className="flex gap-2 overflow-x-auto border-t border-slate-100 px-5 py-2.5 lg:hidden">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${
                  pathname === item.href
                    ? "bg-violet-50 text-violet-700"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
