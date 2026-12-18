"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

type SuggestedTask = {
  title: string;
  description: string;
  owner: string | null;
  due_date: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  source_excerpt: string;
};

type Note = {
  id: number;
  title: string;
  original_content: string;
  summary: string;
  decisions: string[];
  suggested_tasks: SuggestedTask[];
  processing_status: string;
  created_at: string;
};

type ProcessResponse = {
  note: Note;
  suggested_tasks: SuggestedTask[];
  approval_required: boolean;
};

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestedTask[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadNotes() {
    try {
      const data = await apiRequest<Note[]>("/notes/");
      setNotes(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load notes.");
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchNotes() {
      try {
        const data = await apiRequest<Note[]>("/notes/");
        if (!cancelled) {
          setNotes(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load notes.",
          );
        }
      }
    }

    void fetchNotes();

    return () => {
      cancelled = true;
    };
  }, []);

  async function processNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    setSelectedNote(null);

    try {
      const result = await apiRequest<ProcessResponse>("/notes/process/", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          original_content: content.trim(),
        }),
      });

      setSelectedNote(result.note);
      setSuggestions(result.suggested_tasks);
      setMessage("Your note has been analysed. Review the suggestions below.");
      setTitle("");
      setContent("");
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Note processing failed.");
    } finally {
      setLoading(false);
    }
  }

  function updateSuggestion(
    index: number,
    field: keyof SuggestedTask,
    value: string,
  ) {
    setSuggestions((current) =>
      current.map((task, i) =>
        i === index
          ? {
              ...task,
              [field]:
                field === "owner" || field === "due_date"
                  ? value || null
                  : value,
            }
          : task,
      ),
    );
  }

  async function approveNote() {
    if (!selectedNote) return;

    setError("");
    setMessage("");
    setSaving(true);

    try {
      await apiRequest(`/notes/${selectedNote.id}/approve/`, {
        method: "POST",
        body: JSON.stringify({ suggested_tasks: suggestions }),
      });

      setSelectedNote({
        ...selectedNote,
        processing_status: "approved",
      });

      setMessage("Note approved and tasks saved successfully.");
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setSaving(false);
    }
  }

  function openNote(note: Note) {
    setSelectedNote(note);
    setSuggestions(note.suggested_tasks ?? []);
    setError("");
    setMessage("");
  }

  return (
    <div className="min-h-screen">
      <header className="flex h-[76px] items-center justify-between border-b border-[#e9ebf2] bg-white px-5 sm:px-8">
        <div>
          <Link
            href="/"
            className="text-sm text-slate-500 hover:text-violet-600"
          >
            Workspace / Overview
          </Link>
          <h1 className="font-semibold">My notes</h1>
        </div>
        <Link href="/" className="text-sm font-medium text-violet-600">
          Back to dashboard
        </Link>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-5 py-8 sm:px-8">
        <section>
          <p className="text-sm font-semibold text-violet-600">
            AI-POWERED NOTE PROCESSING
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Turn your notes into action.
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Add meeting notes, ideas or transcripts. Review every AI suggestion
            before approving tasks.
          </p>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-[#e9ebf2] bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Process a new note</h3>
          <p className="mt-1 text-sm text-slate-500">
            Gemini will identify key information and suggest actionable tasks.
          </p>

          <form onSubmit={processNote} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="note-title"
                className="mb-2 block text-sm font-medium"
              >
                Note title
              </label>
              <input
                id="note-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={255}
                placeholder="e.g. Product strategy meeting"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <label
                htmlFor="note-content"
                className="mb-2 block text-sm font-medium"
              >
                Your notes
              </label>
              <textarea
                id="note-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
                minLength={20}
                maxLength={50000}
                rows={9}
                placeholder="Paste your meeting notes, ideas or transcript here..."
                className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
              <p className="mt-2 text-xs text-slate-400">
                Minimum 20 characters. Maximum 50,000 characters.
              </p>
            </div>

            <button
              type="submit"
              disabled={
                loading ||
                title.trim().length === 0 ||
                content.trim().length < 20
              }
              className="rounded-xl bg-[#7765e9] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6653d7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Analysing your notes..." : "Analyse with AI"}
            </button>
          </form>
        </section>

        {selectedNote && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-[#e9ebf2] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold">{selectedNote.title}</h3>
                <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                  {selectedNote.processing_status}
                </span>
              </div>

              <div className="mt-6">
                <h4 className="font-semibold">AI summary</h4>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                  {selectedNote.summary || "No summary available."}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h4 className="font-semibold">Key decisions</h4>
                {selectedNote.decisions.length > 0 ? (
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                    {selectedNote.decisions.map((decision, index) => (
                      <li key={index}>{decision}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-slate-400">
                    No decisions identified.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e9ebf2] bg-white p-6 shadow-sm">
              <div>
                <h3 className="text-xl font-semibold">Suggested tasks</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Review and edit these suggestions. Nothing is saved as a task
                  until you approve this note.
                </p>
              </div>

              {suggestions.length === 0 ? (
                <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No tasks were suggested. You can still approve this note.
                </p>
              ) : (
                <div className="mt-6 space-y-5">
                  {suggestions.map((task, index) => (
                    <article
                      key={index}
                      className="rounded-xl border border-slate-200 p-5"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <h4 className="font-semibold">Task {index + 1}</h4>
                        <button
                          type="button"
                          disabled={
                            selectedNote.processing_status === "approved"
                          }
                          onClick={() =>
                            setSuggestions((current) =>
                              current.filter((_, i) => i !== index),
                            )
                          }
                          className="text-xs font-medium text-red-600 hover:text-red-800 disabled:opacity-40"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-2 block text-xs font-medium text-slate-600">
                            Task title
                          </label>
                          <input
                            value={task.title}
                            disabled={
                              selectedNote.processing_status === "approved"
                            }
                            onChange={(e) =>
                              updateSuggestion(index, "title", e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm disabled:bg-slate-50"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-2 block text-xs font-medium text-slate-600">
                            Description
                          </label>
                          <textarea
                            value={task.description}
                            disabled={
                              selectedNote.processing_status === "approved"
                            }
                            onChange={(e) =>
                              updateSuggestion(
                                index,
                                "description",
                                e.target.value,
                              )
                            }
                            rows={2}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm disabled:bg-slate-50"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-medium text-slate-600">
                            Owner
                          </label>
                          <input
                            value={task.owner ?? ""}
                            disabled={
                              selectedNote.processing_status === "approved"
                            }
                            onChange={(e) =>
                              updateSuggestion(index, "owner", e.target.value)
                            }
                            placeholder="Unassigned"
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm disabled:bg-slate-50"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-medium text-slate-600">
                            Due date
                          </label>
                          <input
                            type="date"
                            value={task.due_date ?? ""}
                            disabled={
                              selectedNote.processing_status === "approved"
                            }
                            onChange={(e) =>
                              updateSuggestion(
                                index,
                                "due_date",
                                e.target.value,
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm disabled:bg-slate-50"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-medium text-slate-600">
                            Priority
                          </label>
                          <select
                            value={task.priority}
                            disabled={
                              selectedNote.processing_status === "approved"
                            }
                            onChange={(e) =>
                              updateSuggestion(
                                index,
                                "priority",
                                e.target.value,
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm disabled:bg-slate-50"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-2 block text-xs font-medium text-slate-600">
                            Source excerpt (must match the original note)
                          </label>
                          <textarea
                            value={task.source_excerpt}
                            disabled={
                              selectedNote.processing_status === "approved"
                            }
                            onChange={(e) =>
                              updateSuggestion(
                                index,
                                "source_excerpt",
                                e.target.value,
                              )
                            }
                            rows={2}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm disabled:bg-slate-50"
                          />
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {selectedNote.processing_status === "completed" && (
                <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-500">
                    Approval permanently creates the selected tasks.
                  </p>
                  <button
                    type="button"
                    onClick={approveNote}
                    disabled={
                      saving ||
                      suggestions.some(
                        (task) =>
                          !task.title.trim() || !task.source_excerpt.trim(),
                      )
                    }
                    className="rounded-xl bg-[#7765e9] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6653d7] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "Saving tasks..."
                      : "Approve note and create tasks"}
                  </button>
                </div>
              )}

              {selectedNote.processing_status === "approved" && (
                <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
                  This note has been approved. Its tasks have been saved.
                </p>
              )}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-[#e9ebf2] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Your saved notes</h3>
              <p className="mt-1 text-sm text-slate-500">
                Notes belonging to your account.
              </p>
            </div>
            <span className="text-xs text-slate-400">{notes.length} notes</span>
          </div>

          <div className="mt-5 divide-y divide-slate-100">
            {notes.map((note) => (
              <button
                type="button"
                key={note.id}
                onClick={() => openNote(note)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left hover:bg-slate-50"
              >
                <span>
                  <span className="block text-sm font-medium">
                    {note.title}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {new Date(note.created_at).toLocaleDateString()}
                  </span>
                </span>
                <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                  {note.processing_status}
                </span>
              </button>
            ))}

            {notes.length === 0 && (
              <p className="py-6 text-sm text-slate-400">
                No notes yet. Process your first note above.
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
