"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/app-shell";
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

function formatDate(value: string | null) {
  if (!value) return "No due date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No due date";

  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
  const paths: Record<string, React.ReactNode> = {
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
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    arrow: (
      <>
        <path d="M7 17 17 7M7 7h10v10" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    sparkle: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    activity: (
      <>
        <path d="M3 12h4l3-8 4 16 3-8h4" />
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

function PriorityBadge({ priority }: { priority: DashboardTask["priority"] }) {
  const styles = {
    urgent: "bg-rose-50 text-rose-700 ring-rose-100",
    high: "bg-orange-50 text-orange-700 ring-orange-100",
    medium: "bg-amber-50 text-amber-700 ring-amber-100",
    low: "bg-slate-100 text-slate-600 ring-slate-200",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ring-1 ring-inset ${styles[priority]}`}
    >
      {priority}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    todo: "bg-slate-100 text-slate-600",
    in_progress: "bg-blue-50 text-blue-700",
    done: "bg-emerald-50 text-emerald-700",
    completed: "bg-emerald-50 text-emerald-700",
    processing: "bg-violet-50 text-violet-700",
    failed: "bg-rose-50 text-rose-700",
    approved: "bg-emerald-50 text-emerald-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${
        styles[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function EmptyState({
  icon,
  title,
  description,
  href,
  action,
}: {
  icon: string;
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-9 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
        <Icon name={icon} size={22} />
      </div>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1.5 max-w-xs text-xs leading-5 text-slate-400">
        {description}
      </p>
      <Link
        href={href}
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 transition hover:text-violet-800"
      >
        {action}
        <Icon name="arrow" size={13} />
      </Link>
    </div>
  );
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
        setError("Unable to load your workspace data. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const stats = dashboard?.statistics;
  const totalTasks = stats?.total_tasks ?? 0;
  const completedTasks = stats?.tasks_done ?? 0;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const metricCards = [
    {
      label: "Total notes",
      value: stats?.total_notes ?? 0,
      description: "Notes in your workspace",
      icon: "notes",
      accent: "bg-violet-50 text-violet-700",
      indicator: "bg-violet-500",
    },
    {
      label: "Total tasks",
      value: totalTasks,
      description: "Tasks created",
      icon: "tasks",
      accent: "bg-blue-50 text-blue-700",
      indicator: "bg-blue-500",
    },
    {
      label: "In progress",
      value: stats?.tasks_in_progress ?? 0,
      description: "Tasks being worked on",
      icon: "clock",
      accent: "bg-amber-50 text-amber-700",
      indicator: "bg-amber-500",
    },
    {
      label: "Completed",
      value: completedTasks,
      description: "Tasks successfully completed",
      icon: "check",
      accent: "bg-emerald-50 text-emerald-700",
      indicator: "bg-emerald-500",
    },
  ];

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  })();

  return (
    <AppShell title="Overview">
      <div className="mx-auto w-full max-w-[1440px] space-y-8 px-4 py-6 sm:space-y-9 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
        {/* Welcome section */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
              <p className="text-[10px] font-bold tracking-[0.17em] text-violet-600">
                YOUR PERSONAL OPERATIONS ASSISTANT
              </p>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#17192e] sm:text-3xl">
              {greeting}.
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              A clearer view of your notes, priorities and progress.
            </p>
          </div>

          <Link
            href="/notes"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7157df] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/15 transition hover:-translate-y-0.5 hover:bg-[#6249ce] sm:w-auto"
          >
            <Icon name="plus" size={17} />
            Process a new note
          </Link>
        </section>

        {error && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {/* Metrics */}
        <section className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4 xl:gap-4">
          {metricCards.map((metric) => (
            <article
              key={metric.label}
              className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40 transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`absolute inset-x-0 top-0 h-[3px] ${metric.indicator}`} />
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {metric.label}
                </p>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.accent}`}>
                  <Icon name={metric.icon} size={19} />
                </span>
              </div>
              <div className="mt-5 flex items-end justify-between gap-2">
                <p className="text-3xl font-bold tracking-tight text-[#17192e] tabular-nums">
                  {loading ? "—" : metric.value}
                </p>
                <span className="pb-1 text-[10px] font-medium text-slate-400">
                  Live total
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {metric.description}
              </p>
            </article>
          ))}
        </section>

        {/* AI workspace banner */}
        <section className="relative overflow-hidden rounded-[24px] bg-[#17152f] p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-8 lg:p-9">
          <div className="pointer-events-none absolute -right-16 -top-32 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-36 right-1/3 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] text-violet-200">
                <Icon name="sparkle" size={14} />
                INTELLIGENT WORKFLOW
              </div>
              <h2 className="max-w-xl text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-[34px]">
                Turn scattered thoughts into meaningful progress.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">
                Transform meeting notes, ideas and transcripts into organised
                summaries, decisions and actionable tasks. You stay in control
                of every approval.
              </p>
            </div>

            <Link
              href="/notes"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-[#28204d] shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
            >
              Start with a note
              <Icon name="arrow" size={16} />
            </Link>
          </div>
        </section>

        {/* Progress and task overview */}
        <section className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
          <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#17192e]">
                  Task progress
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Your overall completion
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Icon name="activity" size={18} />
              </span>
            </div>

            {loading ? (
              <div className="mt-8 space-y-3">
                <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-2 animate-pulse rounded-full bg-slate-100" />
              </div>
            ) : (
              <>
                <div className="mt-8 flex items-end gap-2">
                  <p className="text-4xl font-bold tracking-tight text-[#17192e] tabular-nums">
                    {completionRate}%
                  </p>
                  <p className="pb-1 text-xs text-slate-400">
                    completed
                  </p>
                </div>

                <div
                  className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label="Task completion"
                  aria-valuenow={completionRate}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-700"
                    style={{ width: `${completionRate}%` }}
                  />
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  {completedTasks} of {totalTasks} tasks completed
                </p>
              </>
            )}

            <div className="mt-7 space-y-4 border-t border-slate-100 pt-5">
              {[
                {
                  label: "To do",
                  value: stats?.tasks_todo ?? 0,
                  color: "bg-slate-400",
                },
                {
                  label: "In progress",
                  value: stats?.tasks_in_progress ?? 0,
                  color: "bg-blue-500",
                },
                {
                  label: "Completed",
                  value: completedTasks,
                  color: "bg-emerald-500",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`h-2 w-2 rounded-full ${item.color}`} />
                    <span className="text-xs font-medium text-slate-500">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-700 tabular-nums">
                    {loading ? "—" : item.value}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href="/tasks"
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
            >
              Manage all tasks
              <Icon name="arrow" size={14} />
            </Link>
          </article>

          {/* Upcoming tasks */}
          <article className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#17192e]">
                  Upcoming tasks
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  The next things on your agenda
                </p>
              </div>
              <Link
                href="/tasks"
                className="shrink-0 text-xs font-bold text-violet-600 hover:text-violet-800"
              >
                View all →
              </Link>
            </div>

            {loading ? (
              <div className="space-y-5">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="animate-pulse space-y-2">
                    <div className="h-4 w-2/3 rounded bg-slate-100" />
                    <div className="h-3 w-1/3 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : dashboard?.upcoming_tasks.length ? (
              <div className="divide-y divide-slate-100">
                {dashboard.upcoming_tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex min-w-0 flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                        <Icon name="calendar" size={15} />
                      </span>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-slate-800">
                          {task.title}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {task.owner || "Unassigned"}
                          <span className="mx-1.5">·</span>
                          {formatDate(task.due_date)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pl-10 sm:pl-0">
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="tasks"
                title="Nothing on your agenda"
                description="Your upcoming tasks will appear here once you create or approve some tasks."
                href="/tasks"
                action="Create a task"
              />
            )}
          </article>
        </section>

        {/* Recent activity */}
        <section className="grid gap-5 xl:grid-cols-2">
          <article className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#17192e]">
                  Recent notes
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Your latest captured information
                </p>
              </div>
              <Link
                href="/notes"
                className="shrink-0 text-xs font-bold text-violet-600 hover:text-violet-800"
              >
                All notes →
              </Link>
            </div>

            {loading ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Loading recent notes...
              </p>
            ) : dashboard?.recent_notes.length ? (
              <div className="space-y-4">
                {dashboard.recent_notes.map((note) => (
                  <div
                    key={note.id}
                    className="flex min-w-0 items-start gap-3 rounded-xl p-2 transition hover:bg-slate-50"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                      <Icon name="notes" size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-slate-800">
                        {note.title}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatDate(note.created_at)}
                      </p>
                    </div>
                    <StatusBadge status={note.processing_status} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="notes"
                title="Your notes start here"
                description="Capture a meeting, idea or conversation and let AI organise the important details."
                href="/notes"
                action="Process your first note"
              />
            )}
          </article>

          <article className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#17192e]">
                  Recent task activity
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Your latest task updates
                </p>
              </div>
              <Link
                href="/tasks"
                className="shrink-0 text-xs font-bold text-violet-600 hover:text-violet-800"
              >
                All tasks →
              </Link>
            </div>

            {loading ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Loading recent activity...
              </p>
            ) : dashboard?.recent_tasks.length ? (
              <div className="space-y-4">
                {dashboard.recent_tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex min-w-0 items-start gap-3 rounded-xl p-2 transition hover:bg-slate-50"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Icon name="tasks" size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-slate-800">
                        {task.title}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Updated {formatDate(task.updated_at)}
                      </p>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="activity"
                title="No task activity yet"
                description="Tasks created from your notes or added manually will appear here."
                href="/tasks"
                action="Explore your tasks"
              />
            )}
          </article>
        </section>

        <footer className="border-t border-slate-200/70 pb-2 pt-6 text-center text-[11px] text-slate-400">
          <span className="font-semibold text-slate-500">Ndosi Assistant</span>
          <span className="mx-2">·</span>
          Turn messy notes into meaningful action.
        </footer>
      </div>
    </AppShell>
  );
}
