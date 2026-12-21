"use client";

import Link from "next/link";
import AppShell from "@/components/app-shell";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api";

type Priority = "low" | "medium" | "high" | "urgent";
type Status = "todo" | "in_progress" | "done";

type Task = {
  id: number;
  note: number | null;
  title: string;
  description: string;
  owner: string;
  due_date: string | null;
  priority: Priority;
  status: Status;
  source_excerpt: string;
  created_at: string;
  updated_at: string;
};

type TaskForm = {
  title: string;
  description: string;
  owner: string;
  due_date: string;
  priority: Priority;
};

const emptyForm: TaskForm = {
  title: "",
  description: "",
  owner: "",
  due_date: "",
  priority: "medium",
};

const priorityStyles: Record<Priority, string> = {
  low: "border-slate-200 bg-slate-50 text-slate-600",
  medium: "border-blue-100 bg-blue-50 text-blue-700",
  high: "border-amber-100 bg-amber-50 text-amber-700",
  urgent: "border-rose-100 bg-rose-50 text-rose-700",
};

const statusStyles: Record<Status, string> = {
  todo: "border-slate-200 bg-slate-50 text-slate-600",
  in_progress: "border-violet-100 bg-violet-50 text-violet-700",
  done: "border-emerald-100 bg-emerald-50 text-emerald-700",
};

const statusLabels: Record<Status, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Completed",
};

function formatDate(value: string | null) {
  if (!value) return "No due date";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  accent,
}: {
  label: string;
  value: number;
  detail: string;
  icon: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e9eaf2] bg-white p-5 shadow-[0_2px_12px_rgba(25,25,55,0.025)]">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${accent}`}>
          {icon}
        </span>
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-tight text-[#191a31]">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#20213a] outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10";

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingForm, setEditingForm] = useState<TaskForm>(emptyForm);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadTasks() {
    const data = await apiRequest<Task[]>("/tasks/");
    setTasks(data);
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchTasks() {
      try {
        const data = await apiRequest<Task[]>("/tasks/");
        if (!cancelled) setTasks(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load tasks.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchTasks();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const matchesStatus =
          statusFilter === "all" || task.status === statusFilter;
        const matchesPriority =
          priorityFilter === "all" || task.priority === priorityFilter;
        return matchesStatus && matchesPriority;
      }),
    [tasks, statusFilter, priorityFilter],
  );

  const counts = {
    total: tasks.length,
    todo: tasks.filter((task) => task.status === "todo").length,
    inProgress: tasks.filter((task) => task.status === "in_progress").length,
    done: tasks.filter((task) => task.status === "done").length,
  };

  const completion = counts.total
    ? Math.round((counts.done / counts.total) * 100)
    : 0;

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    try {
      await apiRequest<Task>("/tasks/", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          due_date: form.due_date || null,
          note: null,
        }),
      });

      setForm(emptyForm);
      setShowForm(false);
      setMessage("Your task has been created.");
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create task.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(task: Task) {
    setEditingId(task.id);
    setEditingForm({
      title: task.title,
      description: task.description,
      owner: task.owner,
      due_date: task.due_date ?? "",
      priority: task.priority,
    });
    setError("");
    setMessage("");
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingId === null) return;

    setError("");
    setMessage("");
    setSaving(true);

    try {
      await apiRequest<Task>(`/tasks/${editingId}/`, {
        method: "PATCH",
        body: JSON.stringify({
          ...editingForm,
          due_date: editingForm.due_date || null,
        }),
      });

      setEditingId(null);
      setMessage("Task changes saved.");
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update task.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(task: Task, status: Status) {
    setError("");
    setMessage("");

    try {
      const updated = await apiRequest<Task>(`/tasks/${task.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setTasks((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setMessage("Task status updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update task status.",
      );
    }
  }

  async function deleteTask(task: Task) {
    const confirmed = window.confirm(
      `Delete "${task.title}"? This action cannot be undone.`,
    );
    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(`/tasks/${task.id}/`, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
      setMessage("Task deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete task.");
    }
  }

  return (
    <AppShell title="My tasks">
      <div className="mx-auto max-w-7xl space-y-8 px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
        <section className="relative overflow-hidden rounded-[28px] bg-[#19172f] px-6 py-8 text-white shadow-[0_16px_50px_rgba(30,24,65,0.12)] sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-32 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-36 right-1/3 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-violet-200">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-300" />
                PERSONAL WORKSPACE
              </div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Make progress,
                <span className="block text-violet-300">one task at a time.</span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300">
                Keep your priorities clear, stay on top of commitments, and turn
                your plans into meaningful progress.
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowForm((current) => !current);
                  setError("");
                }}
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#282344] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-violet-50"
              >
                <span className="text-lg leading-none">+</span>
                {showForm ? "Close task form" : "Create a task"}
              </button>
            </div>

            <div className="w-full max-w-xs rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-200">
                  Overall progress
                </span>
                <span className="text-sm font-semibold text-violet-200">
                  {completion}%
                </span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-400 to-indigo-300 transition-all duration-500"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span>{counts.done} completed</span>
                <span>{counts.total} total tasks</span>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3.5 text-sm text-rose-700"
          >
            <span className="font-semibold">!</span>
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-700"
          >
            <span className="font-semibold">✓</span>
            {message}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="All tasks"
            value={counts.total}
            detail="Your complete task list"
            icon="◫"
            accent="bg-violet-50 text-violet-600"
          />
          <MetricCard
            label="To do"
            value={counts.todo}
            detail="Waiting to get started"
            icon="○"
            accent="bg-slate-100 text-slate-600"
          />
          <MetricCard
            label="In progress"
            value={counts.inProgress}
            detail="Currently underway"
            icon="◷"
            accent="bg-blue-50 text-blue-600"
          />
          <MetricCard
            label="Completed"
            value={counts.done}
            detail="Successfully finished"
            icon="✓"
            accent="bg-emerald-50 text-emerald-600"
          />
        </section>

        {showForm && (
          <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-[0_8px_30px_rgba(75,55,145,0.06)]">
            <div className="border-b border-slate-100 bg-gradient-to-r from-violet-50/80 to-white px-6 py-5 sm:px-7">
              <p className="text-xs font-semibold uppercase tracking-[0.13em] text-violet-600">
                New commitment
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[#191a31]">
                Create a task
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add the details you need to keep this action moving.
              </p>
            </div>

            <form onSubmit={createTask} className="space-y-5 p-6 sm:p-7">
              <Field label="Task title">
                <input
                  required
                  maxLength={255}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="What needs to get done?"
                  className={inputClass}
                />
              </Field>

              <Field label="Description">
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Add context or useful details..."
                  className={inputClass}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Owner">
                  <input
                    value={form.owner}
                    onChange={(e) =>
                      setForm({ ...form, owner: e.target.value })
                    }
                    placeholder="Unassigned"
                    className={inputClass}
                  />
                </Field>
                <Field label="Due date">
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(e) =>
                      setForm({ ...form, due_date: e.target.value })
                    }
                    className={inputClass}
                  />
                </Field>
                <Field label="Priority">
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value as Priority })
                    }
                    className={inputClass}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </Field>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  disabled={saving || !form.title.trim()}
                  className="rounded-xl bg-[#7765e9] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#6653d7] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Creating task..." : "Create task"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#e9eaf2] bg-white shadow-[0_2px_12px_rgba(25,25,55,0.025)]">
          <div className="flex flex-col justify-between gap-5 border-b border-slate-100 px-6 py-6 sm:px-7 lg:flex-row lg:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                <h2 className="text-lg font-semibold tracking-tight text-[#191a31]">
                  Your task list
                </h2>
              </div>
              <p className="mt-1.5 text-sm text-slate-500">
                {filteredTasks.length} of {tasks.length} tasks shown
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600 outline-none focus:border-violet-400"
              >
                <option value="all">All statuses</option>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Completed</option>
              </select>
              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600 outline-none focus:border-violet-400"
              >
                <option value="all">All priorities</option>
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
                <option value="urgent">Urgent priority</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4 p-6 sm:p-7">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-xl border border-slate-100 p-5"
                >
                  <div className="h-4 w-2/5 rounded bg-slate-100" />
                  <div className="mt-4 h-3 w-3/4 rounded bg-slate-100" />
                  <div className="mt-5 h-7 w-1/3 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="px-6 py-16 text-center sm:px-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-2xl text-violet-500">
                ✓
              </div>
              <h3 className="mt-5 font-semibold text-[#191a31]">
                {tasks.length === 0 ? "A fresh start" : "No matching tasks"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                {tasks.length === 0
                  ? "Your task list is empty. Create your first task or process a note to turn ideas into action."
                  : "Try changing your filters to see more tasks."}
              </p>
              {tasks.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="mt-5 rounded-xl bg-[#7765e9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6653d7]"
                >
                  Create your first task
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTasks.map((task) => (
                <article key={task.id} className="px-6 py-6 transition hover:bg-slate-50/40 sm:px-7">
                  {editingId === task.id ? (
                    <form onSubmit={saveTask} className="space-y-5">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.13em] text-violet-600">
                          Editing task
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-[#191a31]">
                          Update task details
                        </h3>
                      </div>

                      <Field label="Task title">
                        <input
                          required
                          maxLength={255}
                          value={editingForm.title}
                          onChange={(e) =>
                            setEditingForm({
                              ...editingForm,
                              title: e.target.value,
                            })
                          }
                          className={inputClass}
                        />
                      </Field>

                      <Field label="Description">
                        <textarea
                          rows={3}
                          value={editingForm.description}
                          onChange={(e) =>
                            setEditingForm({
                              ...editingForm,
                              description: e.target.value,
                            })
                          }
                          className={inputClass}
                        />
                      </Field>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Owner">
                          <input
                            value={editingForm.owner}
                            onChange={(e) =>
                              setEditingForm({
                                ...editingForm,
                                owner: e.target.value,
                              })
                            }
                            placeholder="Unassigned"
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Due date">
                          <input
                            type="date"
                            value={editingForm.due_date}
                            onChange={(e) =>
                              setEditingForm({
                                ...editingForm,
                                due_date: e.target.value,
                              })
                            }
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Priority">
                          <select
                            value={editingForm.priority}
                            onChange={(e) =>
                              setEditingForm({
                                ...editingForm,
                                priority: e.target.value as Priority,
                              })
                            }
                            className={inputClass}
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                          </select>
                        </Field>
                      </div>

                      <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                        <button
                          type="submit"
                          disabled={saving || !editingForm.title.trim()}
                          className="rounded-xl bg-[#7765e9] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save changes"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusStyles[task.status]}`}>
                              {statusLabels[task.status]}
                            </span>
                            <span className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${priorityStyles[task.priority]}`}>
                              {task.priority}
                            </span>
                          </div>

                          <h3 className={`mt-3 text-base font-semibold tracking-tight ${task.status === "done" ? "text-slate-400 line-through" : "text-[#191a31]"}`}>
                            {task.title}
                          </h3>

                          {task.description && (
                            <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-500">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="text-slate-400">◉</span>
                              {task.owner || "Unassigned"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="text-slate-400">▦</span>
                              {formatDate(task.due_date)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                          <select
                            aria-label={`Status for ${task.title}`}
                            value={task.status}
                            onChange={(e) =>
                              updateStatus(task, e.target.value as Status)
                            }
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 outline-none focus:border-violet-400"
                          >
                            <option value="todo">To do</option>
                            <option value="in_progress">In progress</option>
                            <option value="done">Completed</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => startEditing(task)}
                            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTask(task)}
                            className="rounded-xl border border-rose-100 px-3.5 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {task.source_excerpt && (
                        <div className="mt-5 rounded-xl border border-slate-100 bg-[#fafafe] p-4">
                          <div className="mb-2 flex items-center gap-2">
                            <span className="text-xs text-violet-500">↳</span>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                              Original note excerpt
                            </p>
                          </div>
                          <blockquote className="border-l-2 border-violet-200 pl-3 text-sm italic leading-6 text-slate-600">
                            “{task.source_excerpt}”
                          </blockquote>
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col items-center justify-between gap-3 pb-2 text-sm sm:flex-row">
          <p className="text-slate-400">
            Keep your next action clear and achievable.
          </p>
          <Link
            href="/notes"
            className="font-semibold text-violet-600 transition hover:text-violet-800"
          >
            Turn a note into tasks →
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
