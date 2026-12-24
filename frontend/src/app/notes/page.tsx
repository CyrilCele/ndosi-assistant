"use client";

import AppShell from "@/components/app-shell";
import { useEffect, useRef, useState, type FormEvent } from "react";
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
  source_type: "text" | "document";
  source_filename: string;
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

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
    completed: "bg-violet-50 text-violet-700 ring-violet-600/10",
    processing: "bg-amber-50 text-amber-700 ring-amber-600/10",
    failed: "bg-red-50 text-red-700 ring-red-600/10",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${styles[status] ?? "bg-slate-100 text-slate-600 ring-slate-500/10"}`}>
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {status.replaceAll("_", " ")}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    low: "bg-slate-100 text-slate-600",
    medium: "bg-blue-50 text-blue-700",
    high: "bg-orange-50 text-orange-700",
    urgent: "bg-red-50 text-red-700",
  };

  return (
    <span className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${styles[priority] ?? styles.medium}`}>
      {priority}
    </span>
  );
}

function SparkleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path strokeLinecap="round" strokeLinejoin="round" d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
      <path strokeLinecap="round" d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
    </svg>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestedTask[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [titleError, setTitleError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const submissionLockRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadNotes() {
    try {
      const data = await apiRequest<Note[]>("/notes/");
      setNotes(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load notes.");
    } finally {
      setLoadingNotes(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchNotes() {
      try {
        const data = await apiRequest<Note[]>("/notes/");
        if (!cancelled) setNotes(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load notes.");
        }
      } finally {
        if (!cancelled) setLoadingNotes(false);
      }
    }

    void fetchNotes();
    return () => {
      cancelled = true;
    };
  }, []);

  async function processNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submissionLockRef.current) return;

    setError("");
    setMessage("");

    if (!title.trim()) {
      setTitleError("Please add a title so you can find this note later.");
      titleInputRef.current?.focus();
      return;
    }

    setTitleError("");
    submissionLockRef.current = true;
    setLoading(true);
    setSelectedNote(null);

    try {
      let result: ProcessResponse;

      if (selectedFile) {
        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("file", selectedFile);

        result = await apiRequest<ProcessResponse>("/notes/upload/", {
          method: "POST",
          body: formData,
        });
      } else {
        result = await apiRequest<ProcessResponse>("/notes/process/", {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            original_content: content.trim(),
          }),
        });
      }

      setSelectedNote(result.note);
      setSuggestions(result.suggested_tasks);
      setMessage("Your note has been analysed. Review the suggestions before approving.");
      setTitle("");
      setContent("");
      setSelectedFile(null);
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Note processing failed.");
      await loadNotes();
    } finally {
      submissionLockRef.current = false;
      setLoading(false);
    }
  }

  async function retryNote() {
    if (!selectedNote || selectedNote.processing_status !== "failed" || retrying) return;

    setError("");
    setMessage("");
    setRetrying(true);

    try {
      const result = await apiRequest<ProcessResponse>(`/notes/${selectedNote.id}/retry/`, {
        method: "POST",
      });

      setSelectedNote(result.note);
      setSuggestions(result.suggested_tasks);
      setMessage("Your note has been analysed. Review the suggestions before approving.");
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to retry note analysis.");
      await loadNotes();
    } finally {
      setRetrying(false);
    }
  }

  function updateSuggestion(index: number, field: keyof SuggestedTask, value: string) {
    setSuggestions((current) =>
      current.map((task, i) =>
        i === index
          ? {
              ...task,
              [field]: field === "owner" || field === "due_date" ? value || null : value,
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

      setSelectedNote({ ...selectedNote, processing_status: "approved" });
      setMessage("Note approved. Your tasks have been saved successfully.");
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

  const approved = selectedNote?.processing_status === "approved";
  const canApprove = selectedNote?.processing_status === "completed";

  return (
    <AppShell title="My notes">
      <div className="mx-auto max-w-7xl space-y-8 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
        <section className="relative overflow-hidden rounded-3xl border border-[#e9e8f4] bg-white p-6 shadow-[0_8px_35px_rgba(30,27,75,0.035)] sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-100/70 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-700">
                <SparkleIcon className="h-3.5 w-3.5" />
                Intelligent workspace
              </div>
              <h2 className="text-3xl font-semibold tracking-tight text-[#19182d] sm:text-4xl">
                From scattered thoughts
                <span className="text-violet-600"> to clear action.</span>
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
                Bring your meeting notes, ideas and transcripts together. Ndosi Assistant
                organises the important details and helps turn them into meaningful next steps.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-5 py-3">
                <p className="text-2xl font-semibold tabular-nums text-[#19182d]">{notes.length}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">Saved notes</p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-5 py-3">
                <p className="text-2xl font-semibold tabular-nums text-[#19182d]">
                  {notes.filter((note) => note.processing_status === "approved").length}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">Approved</p>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700">
            <span className="mt-0.5 font-bold">!</span>
            <p>{error}</p>
          </div>
        )}

        {message && (
          <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800">
            <span className="font-bold">✓</span>
            <p>{message}</p>
          </div>
        )}

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,0.75fr)]">
          <div className="overflow-hidden rounded-3xl border border-[#e9e8f4] bg-white shadow-[0_8px_35px_rgba(30,27,75,0.035)]">
            <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5Z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#19182d]">Create a new note</h3>
                  <p className="mt-0.5 text-xs text-slate-500">Give your raw notes a little structure.</p>
                </div>
              </div>
            </div>

            <form onSubmit={processNote} className="space-y-5 p-6 sm:p-8">
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="note-title" className="block text-xs font-semibold text-slate-700">
                    Give your note a title
                  </label>
                  <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700">
                    Required
                  </span>
                </div>
                <input
                  ref={titleInputRef}
                  id="note-title"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    if (event.target.value.trim()) setTitleError("");
                  }}
                  aria-invalid={Boolean(titleError)}
                  aria-describedby={titleError ? "note-title-error" : "note-title-help"}
                  maxLength={255}
                  placeholder="e.g. Product strategy meeting"
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4 focus:ring-violet-500/10 ${titleError ? "border-red-300 focus:border-red-400" : "border-slate-200 focus:border-violet-400"}`}
                />
                {titleError ? (
                  <p id="note-title-error" role="alert" className="mt-2 flex items-center gap-2 text-xs font-medium text-red-600">
                    <span aria-hidden="true">!</span>
                    {titleError}
                  </p>
                ) : (
                  <p id="note-title-help" className="mt-2 text-[11px] leading-5 text-slate-400">
                    This is how your note will appear in your saved notes.
                  </p>
                )}
                {selectedFile && !title.trim() && !titleError && (
                  <p className="mt-2 rounded-xl border border-violet-100 bg-violet-50/70 px-3 py-2.5 text-xs leading-5 text-violet-800">
                    <span className="font-semibold">One last step:</span> add a title for this document before analysing it.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4">
                <label
                  htmlFor="document-upload"
                  className="mb-2 block text-xs font-semibold text-slate-700"
                >
                  Upload a document instead
                </label>

                <input
                  id="document-upload"
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  disabled={loading}
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setSelectedFile(file);

                    if (file) {
                      setContent("");
                      setTitleError("");
                    }
                  }}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-violet-700 hover:file:bg-violet-100"
                />

                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  PDF and DOCX: maximum 20 MB each. TXT: maximum 5 MB.
                  Extracted text must not exceed 50,000 characters.
                </p>

                {selectedFile && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-100 bg-white px-3 py-2">
                    <span className="min-w-0 truncate text-xs font-medium text-slate-700">
                      Selected: {selectedFile.name}
                    </span>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => setSelectedFile(null)}
                      className="shrink-0 text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                    >
                      Remove file
                    </button>
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="note-content" className="block text-xs font-semibold text-slate-700">
                    Your notes or transcript
                  </label>
                  <span className="text-[10px] tabular-nums text-slate-400">
                    {content.length.toLocaleString()} / 50,000
                  </span>
                </div>
                <textarea
                  id="note-content"
                  value={content}
                  onChange={(event) => {
                    setContent(event.target.value);
                    if (event.target.value) {
                      setSelectedFile(null);
                    }
                  }}
                  required={!selectedFile}
                  disabled={!!selectedFile || loading}
                  minLength={selectedFile ? undefined : 20}
                  maxLength={50000}
                  rows={11}
                  placeholder={"Paste your meeting notes, ideas or transcript here...\n\nDon't worry about formatting. Add your raw thoughts and let Ndosi Assistant organise the information."}
                  className="w-full resize-y rounded-xl border border-slate-200 bg-[#fcfcfe] px-4 py-4 text-sm leading-7 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60"
                />
                <p className="mt-2 text-[11px] text-slate-400">
                  Minimum 20 characters. Maximum 50,000 characters.
                </p>
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <p className="max-w-xs text-xs leading-5 text-slate-500">
                  Your original note is retained so you can trace suggestions back to their source.
                </p>
                <button
                  type="submit"
                  disabled={
                    loading ||
                    (!selectedFile && content.trim().length < 20)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7157df] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/15 transition hover:-translate-y-0.5 hover:bg-[#6248cf] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <SparkleIcon className="h-4 w-4" />
                      Analyse with AI
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <aside className="flex flex-col gap-4">
            <div className="relative flex-1 overflow-hidden rounded-3xl bg-[#19172f] p-6 text-white shadow-[0_12px_35px_rgba(25,23,47,0.14)] sm:p-7">
              <div className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-violet-500/20 blur-3xl" />
              <div className="relative">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-violet-200">
                  <SparkleIcon className="h-6 w-6" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-200">Your AI workflow</p>
                <h3 className="mt-2 text-xl font-semibold leading-7">Clarity without losing context.</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  AI does the organising. You stay in control of every decision.
                </p>

                <div className="mt-7 space-y-5">
                  {[
                    ["01", "Capture", "Add your unstructured notes."],
                    ["02", "Understand", "Review summaries and decisions."],
                    ["03", "Take action", "Edit and approve suggested tasks."],
                  ].map(([number, heading, description]) => (
                    <div key={number} className="flex gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[11px] font-bold text-violet-200">{number}</span>
                      <div>
                        <p className="text-sm font-semibold">{heading}</p>
                        <p className="mt-0.5 text-xs leading-5 text-slate-400">{description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-5">
              <div className="flex items-center gap-2 text-violet-800">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 1.8 18.6A1.6 1.6 0 0 0 3.2 21h17.6a1.6 1.6 0 0 0 1.4-2.4L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                </svg>
                <p className="text-xs font-bold">Human approval stays in control</p>
              </div>
              <p className="mt-2 text-xs leading-5 text-violet-900/70">
                Suggested tasks are not saved until you review and approve them. Missing owners and dates are never assumed.
              </p>
            </div>
          </aside>
        </section>

        {selectedNote && (
          <section className="space-y-5" aria-label="Note analysis and review">
            <div className="overflow-hidden rounded-3xl border border-[#e9e8f4] bg-white shadow-[0_8px_35px_rgba(30,27,75,0.035)]">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">Analysis result</p>
                  <h3 className="mt-1 truncate text-xl font-semibold text-[#19182d]">{selectedNote.title}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={selectedNote.processing_status} />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNote(null);
                      setSuggestions([]);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Close review
                  </button>
                </div>
              </div>

              {selectedNote.processing_status === "failed" && (
                <div className="flex flex-col gap-4 border-b border-amber-100 bg-amber-50/70 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600">!</span>
                    <div>
                      <p className="text-sm font-semibold text-amber-900">This note hasn’t been analysed yet.</p>
                      <p className="mt-1 text-xs leading-5 text-amber-800/80">
                        Your original content is safe. You can retry the analysis without uploading the document again.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={retryNote}
                    disabled={retrying}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7157df] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6248cf] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {retrying ? (
                      <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />Retrying...</>
                    ) : "Retry analysis"}
                  </button>
                </div>
              )}

              <div className="grid gap-0 lg:grid-cols-[1.3fr_0.7fr]">
                <div className="p-6 sm:p-8">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                      <SparkleIcon className="h-4 w-4" />
                    </span>
                    <h4 className="text-sm font-semibold text-[#19182d]">AI summary</h4>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {selectedNote.summary || "No summary available."}
                  </p>
                </div>

                <div className="border-t border-slate-100 bg-[#fafafe] p-6 sm:p-8 lg:border-l lg:border-t-0">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
                      </svg>
                    </span>
                    <h4 className="text-sm font-semibold text-[#19182d]">Key decisions</h4>
                    <span className="ml-auto rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-slate-500">{selectedNote.decisions.length}</span>
                  </div>
                  {selectedNote.decisions.length > 0 ? (
                    <ul className="mt-4 space-y-3">
                      {selectedNote.decisions.map((decision, index) => (
                        <li key={index} className="flex gap-2.5 text-sm leading-6 text-slate-600">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          {decision}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-slate-400">No decisions identified.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#e9e8f4] bg-white shadow-[0_8px_35px_rgba(30,27,75,0.035)]">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-[#19182d]">Suggested tasks</h3>
                    <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700">{suggestions.length}</span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Review the details and source evidence. Nothing is saved until you approve.
                  </p>
                </div>
                {approved && <StatusBadge status="approved" />}
              </div>

              <div className="space-y-4 p-5 sm:p-7">
                {suggestions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
                    <p className="text-sm font-semibold text-slate-700">No tasks suggested</p>
                    <p className="mt-1 text-xs text-slate-500">You can still approve this note without creating tasks.</p>
                  </div>
                ) : (
                  suggestions.map((task, index) => (
                    <article key={index} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-violet-200 sm:p-6">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-xs font-bold text-violet-700">{index + 1}</span>
                          <h4 className="text-sm font-semibold text-[#19182d]">Action item</h4>
                          <PriorityBadge priority={task.priority} />
                        </div>
                        <button
                          type="button"
                          disabled={approved}
                          onClick={() => setSuggestions((current) => current.filter((_, i) => i !== index))}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">Task title</label>
                          <input
                            value={task.title}
                            disabled={approved}
                            onChange={(event) => updateSuggestion(index, "title", event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">Description</label>
                          <textarea
                            value={task.description}
                            disabled={approved}
                            onChange={(event) => updateSuggestion(index, "description", event.target.value)}
                            rows={2}
                            className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-6 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">Owner</label>
                          <input
                            value={task.owner ?? ""}
                            disabled={approved}
                            onChange={(event) => updateSuggestion(index, "owner", event.target.value)}
                            placeholder="Unassigned"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">Due date</label>
                          <input
                            type="date"
                            value={task.due_date ?? ""}
                            disabled={approved}
                            onChange={(event) => updateSuggestion(index, "due_date", event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">Priority</label>
                          <select
                            value={task.priority}
                            disabled={approved}
                            onChange={(event) => updateSuggestion(index, "priority", event.target.value as SuggestedTask["priority"])}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">Source excerpt</label>
                          <textarea
                            value={task.source_excerpt}
                            disabled={approved}
                            onChange={(event) => updateSuggestion(index, "source_excerpt", event.target.value)}
                            rows={2}
                            className="w-full resize-y rounded-xl border border-slate-200 bg-[#fcfcfe] px-3.5 py-2.5 text-sm leading-6 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
                          />
                          <p className="mt-1.5 text-[10px] text-slate-400">This excerpt must match the original note.</p>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>

              {canApprove && (
                <div className="flex flex-col justify-between gap-4 border-t border-slate-100 bg-[#fafafe] px-6 py-5 sm:flex-row sm:items-center sm:px-8">
                  <div>
                    <p className="text-xs font-semibold text-slate-700">Ready for your review?</p>
                    <p className="mt-1 text-[11px] text-slate-500">Approval permanently creates the selected tasks.</p>
                  </div>
                  <button
                    type="button"
                    onClick={approveNote}
                    disabled={saving || suggestions.some((task) => !task.title.trim() || !task.source_excerpt.trim())}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7157df] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/15 transition hover:bg-[#6248cf] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving tasks..." : "Approve note and create tasks"}
                    {!saving && <span aria-hidden="true">→</span>}
                  </button>
                </div>
              )}

              {approved && (
                <div className="flex items-center gap-3 border-t border-emerald-100 bg-emerald-50/70 px-6 py-5 text-sm font-medium text-emerald-800 sm:px-8">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100">✓</span>
                  This note has been approved. Its tasks have been saved.
                </div>
              )}
            </div>
          </section>
        )}

        <section className="overflow-hidden rounded-3xl border border-[#e9e8f4] bg-white shadow-[0_8px_35px_rgba(30,27,75,0.035)]">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
            <div>
              <h3 className="text-base font-semibold text-[#19182d]">Your saved notes</h3>
              <p className="mt-1 text-xs text-slate-500">Your personal library of processed notes and meeting records.</p>
            </div>
            <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-600">{notes.length} total</span>
          </div>

          <div className="divide-y divide-slate-100 px-5 sm:px-8">
            {notes.map((note) => (
              <button
                type="button"
                key={note.id}
                onClick={() => openNote(note)}
                className={`group flex w-full flex-col justify-between gap-3 py-5 text-left transition sm:flex-row sm:items-center ${selectedNote?.id === note.id ? "bg-violet-50/50" : "hover:bg-slate-50/80"}`}
              >
                <span className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-violet-100 group-hover:text-violet-700">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 3v5h5M9 13h6M9 17h6" />
                    </svg>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#25243a]">{note.title}</span>
                    <span className="mt-1 block text-xs text-slate-400">{formatDate(note.created_at)}</span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-3 pl-[52px] sm:pl-0">
                  <StatusBadge status={note.processing_status} />
                  <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-violet-500">→</span>
                </span>
              </button>
            ))}

            {loadingNotes && (
              <div className="space-y-3 py-6">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex animate-pulse items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/3 rounded bg-slate-100" />
                      <div className="h-2.5 w-1/5 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loadingNotes && notes.length === 0 && (
              <div className="py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                    <path strokeLinecap="round" d="M14 3v5h5M9 13h6M9 17h4" />
                  </svg>
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-700">Your notes will appear here</p>
                <p className="mt-1 text-xs text-slate-400">Process your first note to get started.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
