"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import LogoutButton from "@/components/logout-button";
import { apiRequest } from "@/lib/api";

type DashboardTask = {
  id: number;
  title: string;
  description: string;
  owner: string;
  due_date: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: "todo" | "in_progress" | "done";
  updated_at: string;
};

type DashboardNote = {
  id: number;
  title: string;
  summary: string;
  processing_status: string;
  created_at: string;
};

type DashboardData = {
  statistics: {
    total_notes: number;
    total_tasks: number;
    tasks_todo: number;
    tasks_in_progress: number;
    tasks_done: number;
  };
  upcoming_tasks: DashboardTask[];
  recent_notes: DashboardNote[];
  recent_tasks: DashboardTask[];
};



function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    notes: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    tasks: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="m7 12 3 3 7-7" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-1.8L6.9 12l1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 1.9Z" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </>
    ),
    arrow: (
      <>
        <path d="M7 17 17 7M7 7h10v10" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function SidebarLink({
  icon,
  label,
  active = false,
  href = "#",
}: {
  icon: string;
  label: string;
  active?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
        active
          ? "bg-white/10 text-white"
          : "text-slate-400 hover:bg-white/5 hover:text-white"
      }`}
    >
      <Icon name={icon} size={19} />
      {label}
    </Link>
  );
}

function formatDate(value: string | null): string {
  if (!value) return "No due date";

  const date = value.includes("T")
    ? new Date(value)
    : new Date(`${value}T00:00:00`);

  return date.toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Home() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const data = await apiRequest<DashboardData>("/dashboard/");
        setDashboard(data);
      } catch {
        setError("Unable to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const stats = [
    {
      label: "Total notes",
      value: dashboard?.statistics.total_notes ?? 0,
      change: "Notes in your workspace",
      icon: "N",
      color: "bg-violet-100 text-violet-700",
    },
    {
      label: "Total tasks",
      value: dashboard?.statistics.total_tasks ?? 0,
      change: "Tasks created",
      icon: "T",
      color: "bg-blue-100 text-blue-700",
    },
    {
      label: "To-do tasks",
      value: dashboard?.statistics.tasks_todo ?? 0,
      change: "Tasks awaiting action",
      icon: "!",
      color: "bg-amber-100 text-amber-700",
    },
    {
      label: "Completed tasks",
      value: dashboard?.statistics.tasks_done ?? 0,
      change: "Tasks completed",
      icon: "✓",
      color: "bg-emerald-100 text-emerald-700",
    },
  ];

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[250px] shrink-0 flex-col bg-[#151b2e] px-5 py-7 text-white lg:flex">
        <Link href="/" className="mb-12 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500 text-lg font-bold">
            N
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight">ndosi</p>
            <p className="text-xs text-slate-400">ASSISTANT</p>
          </div>
        </Link>

        <p className="mb-3 px-4 text-[10px] font-semibold tracking-[0.18em] text-slate-500">
          WORKSPACE
        </p>

        <nav className="space-y-1">
          <SidebarLink icon="dashboard" label="Overview" active href="/" />
          <SidebarLink icon="notes" label="My notes" href="/notes" />
          <SidebarLink icon="tasks" label="My tasks" href="/tasks" />
        </nav>

        <div className="mt-auto">
          <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
              <Icon name="sparkle" />
            </div>
            <p className="text-sm font-semibold">Work smarter with AI</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              Turn your meeting notes into clear, actionable tasks.
            </p>
          </div>

          <SidebarLink icon="settings" label="Settings" href="/settings" />

          <div className="mt-5 flex items-center gap-3 border-t border-white/10 px-2 pt-5">
            <LogoutButton />
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
              U
            </div>
            <div>
              <p className="text-sm font-medium">Your workspace</p>
              <p className="text-xs text-slate-400">Personal account</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex h-[76px] items-center justify-between border-b border-[#e9ebf2] bg-white px-5 sm:px-8 lg:px-10">
          <div>
            <p className="text-sm text-slate-500">Workspace / Overview</p>
            <p className="text-xs font-medium text-slate-400 lg:hidden">
              NDOSI ASSISTANT
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button
              aria-label="Search"
              className="hidden text-slate-500 hover:text-slate-900 sm:block"
            >
              <Icon name="search" />
            </button>
            <button
              aria-label="Notifications"
              className="relative text-slate-500 hover:text-slate-900"
            >
              <Icon name="bell" />
              <span className="absolute right-0 top-0 h-2 w-2 rounded-full border-2 border-white bg-violet-500" />
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
              U
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <section className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm font-medium text-violet-600">
                YOUR PERSONAL OPERATIONS ASSISTANT
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-[#182033]">
                Good morning!
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Here&apos;s what&apos;s happening in your workspace.
              </p>
            </div>

            <Link
              href="/notes"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7765e9] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6653d7]"
            >
              <Icon name="plus" size={18} />
              Process a new note
            </Link>
          </section>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <section className="mb-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#e9ebf2] bg-white p-5 shadow-sm shadow-slate-100/50"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{stat.label}</p>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ${stat.color}`}
                  >
                    {stat.icon}
                  </span>
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{stat.change}</p>
              </div>
            ))}
          </section>

          <section className="mb-9 overflow-hidden rounded-2xl bg-[#211c43] p-6 text-white sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-violet-300">
                  <Icon name="sparkle" size={17} />
                  YOUR AI WORKSPACE
                </div>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  From messy notes to meaningful action.
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Drop in your meeting notes, ideas or transcripts. Let AI
                  organise the important details while you stay in control of
                  every decision.
                </p>
              </div>
              <Link
                href="/notes"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#30275f] transition hover:bg-violet-50"
              >
                Get started
                <Icon name="arrow" size={17} />
              </Link>
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-[#e9ebf2] bg-white p-5 shadow-sm shadow-slate-100/50 sm:p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Upcoming tasks</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Stay on top of what matters.
                  </p>
                </div>
                <Link
                  href="/tasks"
                  className="text-xs font-semibold text-violet-600 hover:text-violet-800"
                >
                  View all
                </Link>
              </div>

              <div className="space-y-5">
                {loading ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Loading upcoming tasks...
                  </p>
                ) : dashboard?.upcoming_tasks.length ? (
                  dashboard.upcoming_tasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-5 last:border-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 h-5 w-5 rounded-full border-2 border-slate-300" />
                        <div>
                          <p className="text-sm font-medium">{task.title}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {task.owner || "Unassigned"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 pl-8 sm:pl-0">
                        <span className="text-xs text-slate-500">
                          {formatDate(task.due_date)}
                        </span>
                        <span
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            task.priority === "urgent" || task.priority === "high"
                              ? "bg-rose-50 text-rose-700"
                              : task.priority === "medium"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-6 text-center text-sm text-slate-400">
                    No upcoming tasks yet. Process a note or create a task to get started.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e9ebf2] bg-white p-5 shadow-sm shadow-slate-100/50 sm:p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Recent notes</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Your latest activity.
                  </p>
                </div>
                <Link
                  href="/notes"
                  className="text-xs font-semibold text-violet-600 hover:text-violet-800"
                >
                  View all
                </Link>
              </div>

              <div className="space-y-5">
                {loading ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Loading recent notes...
                  </p>
                ) : dashboard?.recent_notes.length ? (
                  dashboard.recent_notes.map((note) => (
                    <div key={note.id} className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                        <Icon name="notes" size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {note.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(note.created_at)}
                        </p>
                        <span className="mt-2 inline-flex rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                          {note.processing_status.replaceAll("_", " ")}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-6 text-center text-sm text-slate-400">
                    No notes yet. Process your first note to see it here.
                  </p>
                )}
              </div>
            </div>
          </section>

          <footer className="mt-10 border-t border-[#e9ebf2] pt-5 text-center text-xs text-slate-400">
            Ndosi Assistant · Turn messy notes into meaningful action.
          </footer>
        </div>
      </main>
    </div>
  );
}
