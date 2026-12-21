"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-amber-50 text-amber-700",
  urgent: "bg-rose-50 text-rose-700",
};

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
        if (!cancelled) {
          setTasks(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load tasks.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchTasks();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesStatus =
        statusFilter === "all" || task.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      return matchesStatus && matchesPriority;
    });
  }, [tasks, statusFilter, priorityFilter]);

  const counts = {
    total: tasks.length,
    todo: tasks.filter((task) => task.status === "todo").length,
    inProgress: tasks.filter((task) => task.status === "in_progress").length,
    done: tasks.filter((task) => task.status === "done").length,
  };

  async function createTask(event: React.FormEvent<HTMLFormElement>) {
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
      setMessage("Task created successfully.");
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

  async function saveTask(event: React.FormEvent<HTMLFormElement>) {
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
      setMessage("Task updated successfully.");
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
      await apiRequest(`/tasks/${task.id}/`, {
        method: "DELETE",
      });

      setTasks((current) => current.filter((item) => item.id !== task.id));
      setMessage("Task deleted successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete task.");
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="flex h-[76px] items-center justify-between border-b border-[#e9ebf2] bg-white px-5 sm:px-8">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-[#182033]"
        >
          ndosi <span className="text-violet-600">assistant</span>
        </Link>

        <nav className="flex items-center gap-5 text-sm font-medium text-slate-500">
          <Link href="/" className="hover:text-violet-600">
            Overview
          </Link>
          <Link href="/notes" className="hover:text-violet-600">
            My notes
          </Link>
          <span className="text-violet-600">My tasks</span>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
        <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-medium text-violet-600">
              PERSONAL WORKSPACE
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#182033]">
              My tasks
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Manage your priorities and turn plans into progress.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowForm((current) => !current);
              setError("");
            }}
            className="rounded-xl bg-[#7765e9] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6653d7]"
          >
            {showForm ? "Close form" : "+ Create a task"}
          </button>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            {message}
          </div>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total tasks", value: counts.total },
            { label: "To do", value: counts.todo },
            { label: "In progress", value: counts.inProgress },
            { label: "Completed", value: counts.done },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#e9ebf2] bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-3 text-3xl font-semibold text-[#182033]">
                {item.value}
              </p>
            </div>
          ))}
        </section>

        {showForm && (
          <section className="mb-8 rounded-2xl border border-[#e9ebf2] bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold">Create a new task</h2>

            <form onSubmit={createTask} className="space-y-4">
              <div>
                <label
                  htmlFor="new-title"
                  className="mb-2 block text-sm font-medium"
                >
                  Task title
                </label>
                <input
                  id="new-title"
                  required
                  maxLength={255}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="What needs to get done?"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label
                  htmlFor="new-description"
                  className="mb-2 block text-sm font-medium"
                >
                  Description
                </label>
                <textarea
                  id="new-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Add more details..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="new-owner"
                    className="mb-2 block text-sm font-medium"
                  >
                    Owner
                  </label>
                  <input
                    id="new-owner"
                    value={form.owner}
                    onChange={(e) =>
                      setForm({ ...form, owner: e.target.value })
                    }
                    placeholder="Unassigned"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-date"
                    className="mb-2 block text-sm font-medium"
                  >
                    Due date
                  </label>
                  <input
                    id="new-date"
                    type="date"
                    value={form.due_date}
                    onChange={(e) =>
                      setForm({ ...form, due_date: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-priority"
                    className="mb-2 block text-sm font-medium"
                  >
                    Priority
                  </label>
                  <select
                    id="new-priority"
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value as Priority })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || !form.title.trim()}
                className="rounded-xl bg-[#7765e9] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6653d7] disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create task"}
              </button>
            </form>
          </section>
        )}

        <section className="rounded-2xl border border-[#e9ebf2] bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Your task list</h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredTasks.length} of {tasks.length} tasks
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="all">All statuses</option>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>

              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="all">All priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Loading your tasks...
            </p>
          ) : filteredTasks.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-medium text-slate-700">No tasks found</p>
              <p className="mt-2 text-sm text-slate-500">
                Create a task or change your filters to see your tasks here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTasks.map((task) => (
                <article
                  key={task.id}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  {editingId === task.id ? (
                    <form onSubmit={saveTask} className="space-y-4">
                      <h3 className="font-semibold">Edit task</h3>

                      <input
                        required
                        maxLength={255}
                        aria-label="Task title"
                        value={editingForm.title}
                        onChange={(e) =>
                          setEditingForm({
                            ...editingForm,
                            title: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                      />

                      <textarea
                        aria-label="Task description"
                        rows={3}
                        value={editingForm.description}
                        onChange={(e) =>
                          setEditingForm({
                            ...editingForm,
                            description: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                      />

                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          aria-label="Owner"
                          value={editingForm.owner}
                          onChange={(e) =>
                            setEditingForm({
                              ...editingForm,
                              owner: e.target.value,
                            })
                          }
                          placeholder="Unassigned"
                          className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                        />

                        <input
                          aria-label="Due date"
                          type="date"
                          value={editingForm.due_date}
                          onChange={(e) =>
                            setEditingForm({
                              ...editingForm,
                              due_date: e.target.value,
                            })
                          }
                          className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                        />

                        <select
                          aria-label="Priority"
                          value={editingForm.priority}
                          onChange={(e) =>
                            setEditingForm({
                              ...editingForm,
                              priority: e.target.value as Priority,
                            })
                          }
                          className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>

                      <div className="flex gap-3">
                        <button
                          type="submit"
                          disabled={saving || !editingForm.title.trim()}
                          className="rounded-lg bg-[#7765e9] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save changes"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-col justify-between gap-4 sm:flex-row">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-[#182033]">
                            {task.title}
                          </h3>

                          {task.description && (
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-500">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-2 text-xs">
                            <span
                              className={`rounded-lg px-3 py-1.5 font-medium ${priorityStyles[task.priority]}`}
                            >
                              {task.priority.toUpperCase()}
                            </span>
                            {task.owner ? (
                              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-slate-600">
                                Owner: {task.owner}
                              </span>
                            ) : (
                              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-slate-500">
                                Unassigned
                              </span>
                            )}
                            {task.due_date && (
                              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-slate-600">
                                Due: {task.due_date}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Status for ${task.title}`}
                            value={task.status}
                            onChange={(e) =>
                              updateStatus(task, e.target.value as Status)
                            }
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium"
                          >
                            <option value="todo">To do</option>
                            <option value="in_progress">In progress</option>
                            <option value="done">Done</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => startEditing(task)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteTask(task)}
                            className="rounded-lg border border-rose-100 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {task.source_excerpt && (
                        <div className="mt-5 border-t border-slate-100 pt-4">
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Original note excerpt
                          </p>
                          <blockquote className="rounded-lg bg-slate-50 p-3 text-sm italic leading-6 text-slate-600">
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

        <div className="mt-6 text-center">
          <Link
            href="/notes"
            className="text-sm font-medium text-violet-600 hover:text-violet-800"
          >
            Process another note →
          </Link>
        </div>
      </main>
    </div>
  );
}
