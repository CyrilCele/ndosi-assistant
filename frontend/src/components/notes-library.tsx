"use client";

import { useEffect, useState, type FormEvent } from "react";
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
  suggested_tasks: SuggestedTask[];
  decisions: string[];
  source_type: "text" | "document";
  source_filename: string;
  category: number | null;
  category_name: string | null;
  project: number | null;
  project_name: string | null;
  related_notes: number[];
  processing_status: string;
  created_at: string;
};

type Category = {
  id: number;
  name: string;
};

type Project = {
  id: number;
  name: string;
  description: string;
};

type Props = {
  selectedNoteId: number | null;
  onOpen: (note: Note) => void;
  onRefresh: () => Promise<void>;
};

export default function NotesLibrary({
  selectedNoteId,
  onOpen,
  onRefresh,
}: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");

  const [newCategory, setNewCategory] = useState("");
  const [newProject, setNewProject] = useState("");

  const [linkingNote, setLinkingNote] = useState<number | null>(null);
  const [relatedNoteId, setRelatedNoteId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadMetadata() {
    try {
      const [categoryData, projectData] = await Promise.all([
        apiRequest<Category[]>("/notes/categories/"),
        apiRequest<Project[]>("/notes/projects/"),
      ]);

      setCategories(categoryData);
      setProjects(projectData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your workspace settings.",
      );
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialMetadata() {
      try {
        const [categoryData, projectData] = await Promise.all([
          apiRequest<Category[]>("/notes/categories/"),
          apiRequest<Project[]>("/notes/projects/"),
        ]);

        if (!cancelled) {
          setCategories(categoryData);
          setProjects(projectData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your workspace settings.",
          );
        }
      }
    }

    void loadInitialMetadata();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      const params = new URLSearchParams();

      if (search.trim()) params.set("search", search.trim());
      if (categoryFilter) params.set("category", categoryFilter);
      if (projectFilter) params.set("project", projectFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (sourceFilter) params.set("source_type", sourceFilter);

      const query = params.toString();

      setLoading(true);
      setError("");

      try {
        const data = await apiRequest<Note[]>(
          `/notes/${query ? `?${query}` : ""}`,
        );

        if (!cancelled) setNotes(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load notes.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, categoryFilter, projectFilter, statusFilter, sourceFilter]);

  async function refreshWorkspace() {
    await Promise.all([loadMetadata(), onRefresh()]);
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newCategory.trim() || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest("/notes/categories/", {
        method: "POST",
        body: JSON.stringify({ name: newCategory.trim() }),
      });

      setNewCategory("");
      setMessage("Category created.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create category.");
    } finally {
      setSaving(false);
    }
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newProject.trim() || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest("/notes/projects/", {
        method: "POST",
        body: JSON.stringify({ name: newProject.trim() }),
      });

      setNewProject("");
      setMessage("Project created.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create project.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(id: number) {
    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest(`/notes/categories/${id}/`, {
        method: "DELETE",
      });

      setMessage("Category deleted. Notes previously assigned to it are preserved.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete category.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(id: number) {
    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest(`/notes/projects/${id}/`, {
        method: "DELETE",
      });

      setMessage("Project deleted. Notes previously assigned to it are preserved.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete project.");
    } finally {
      setSaving(false);
    }
  }

  async function updateOrganisation(
    note: Note,
    field: "category" | "project",
    value: string,
  ) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest(`/notes/${note.id}/`, {
        method: "PATCH",
        body: JSON.stringify({
          [field]: value ? Number(value) : null,
        }),
      });

      setMessage("Note organisation updated.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update note.");
    } finally {
      setSaving(false);
    }
  }

  async function linkRelatedNote(note: Note) {
    if (!relatedNoteId || saving) return;

    const relatedId = Number(relatedNoteId);

    if (
      !Number.isInteger(relatedId) ||
      relatedId === note.id ||
      note.related_notes.includes(relatedId)
    ) {
      setError("Choose a different note that is not already linked.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const validRelatedIds = note.related_notes.filter(
        (id) => notes.some((item) => item.id === id),
      );

      await apiRequest(`/notes/${note.id}/`, {
        method: "PATCH",
        body: JSON.stringify({
          related_notes: [...validRelatedIds, relatedId],
        }),
      });

      setRelatedNoteId("");
      setLinkingNote(null);
      setMessage("Related notes linked.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to link notes.");
    } finally {
      setSaving(false);
    }
  }

  async function unlinkRelatedNote(note: Note, relatedId: number) {
    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const validRelatedIds = note.related_notes.filter(
        (id) =>
          id !== relatedId &&
          notes.some((item) => item.id === id),
      );

      await apiRequest(`/notes/${note.id}/`, {
        method: "PATCH",
        body: JSON.stringify({
          related_notes: validRelatedIds,
        }),
      });

      setMessage("Note link removed.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to unlink notes.");
    } finally {
      setSaving(false);
    }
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

  function getStatusStyle(status: string) {
    const styles: Record<string, string> = {
      approved: "bg-emerald-50 text-emerald-700",
      completed: "bg-violet-50 text-violet-700",
      processing: "bg-amber-50 text-amber-700",
      failed: "bg-red-50 text-red-700",
      pending: "bg-slate-100 text-slate-600",
    };

    return styles[status] ?? styles.pending;
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-[#e9e8f4] bg-white shadow-[0_8px_35px_rgba(30,27,75,0.035)]">
      <div className="border-b border-slate-100 px-5 py-6 sm:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-semibold text-[#19182d]">
              Your saved notes
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Search, organise and connect your meeting records.
            </p>
          </div>

          <span className="w-fit rounded-full bg-violet-50 px-3 py-1.5 text-[11px] font-semibold text-violet-700">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </span>
        </div>

        <div className="mt-6">
          <label htmlFor="note-search" className="sr-only">
            Search notes
          </label>
          <div className="relative">
            <svg
              className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m16 16 4 4" />
            </svg>

            <input
              id="note-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search titles, summaries and note content..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-600 outline-none focus:border-violet-300"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-600 outline-none focus:border-violet-300"
          >
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by processing status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-600 outline-none focus:border-violet-300"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="approved">Approved</option>
            <option value="failed">Failed</option>
          </select>

          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-600 outline-none focus:border-violet-300"
          >
            <option value="">All sources</option>
            <option value="text">Typed notes</option>
            <option value="document">Documents</option>
          </select>
        </div>
      </div>

      <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-5 sm:px-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h4 className="text-xs font-bold text-slate-700">
              Categories
            </h4>
            <form onSubmit={createCategory} className="mt-3 flex gap-2">
              <input
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                maxLength={80}
                placeholder="e.g. Meetings, Ideas, Planning"
                aria-label="New category name"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-violet-300"
              />
              <button
                type="submit"
                disabled={saving || !newCategory.trim()}
                className="rounded-lg bg-[#25243f] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((category) => (
                <span
                  key={category.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-600"
                >
                  {category.name}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void deleteCategory(category.id)}
                    aria-label={`Delete ${category.name} category`}
                    className="font-bold text-slate-400 hover:text-red-600 disabled:opacity-50"
                  >
                    ×
                  </button>
                </span>
              ))}
              {categories.length === 0 && (
                <p className="text-[11px] text-slate-400">
                  No categories yet.
                </p>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-700">
              Projects
            </h4>
            <form onSubmit={createProject} className="mt-3 flex gap-2">
              <input
                value={newProject}
                onChange={(event) => setNewProject(event.target.value)}
                maxLength={120}
                placeholder="e.g. Website redesign"
                aria-label="New project name"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-violet-300"
              />
              <button
                type="submit"
                disabled={saving || !newProject.trim()}
                className="rounded-lg bg-[#25243f] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-2">
              {projects.map((project) => (
                <span
                  key={project.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-600"
                >
                  {project.name}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void deleteProject(project.id)}
                    aria-label={`Delete ${project.name} project`}
                    className="font-bold text-slate-400 hover:text-red-600 disabled:opacity-50"
                  >
                    ×
                  </button>
                </span>
              ))}
              {projects.length === 0 && (
                <p className="text-[11px] text-slate-400">
                  No projects yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {(error || message) && (
        <div
          role={error ? "alert" : "status"}
          className={`mx-5 mt-4 rounded-xl px-4 py-3 text-xs sm:mx-8 ${
            error
              ? "border border-red-100 bg-red-50 text-red-700"
              : "border border-emerald-100 bg-emerald-50 text-emerald-700"
          }`}
        >
          {error || message}
          <button
            type="button"
            onClick={() => {
              setError("");
              setMessage("");
            }}
            className="ml-3 font-bold"
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="divide-y divide-slate-100 px-5 sm:px-8">
        {loading && (
          <div className="py-8 text-center text-xs text-slate-400">
            Loading your notes...
          </div>
        )}

        {!loading && !error && notes.length === 0 && (
          <div className="py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                <path d="M14 3v5h5M9 13h6M9 17h6" />
              </svg>
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-700">
              No matching notes
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Try another search or adjust your filters.
            </p>
          </div>
        )}

        {!loading && notes.map((note) => (
          <div
            key={note.id}
            className={`py-5 ${
              selectedNoteId === note.id ? "bg-violet-50/40" : ""
            }`}
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <button
                type="button"
                onClick={() => onOpen(note)}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                    <path d="M14 3v5h5M9 13h6M9 17h6" />
                  </svg>
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[#25243a]">
                    {note.title}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {formatDate(note.created_at)} ·{" "}
                    {note.source_type === "document" ? "Document" : "Typed note"}
                  </span>
                  {note.summary && (
                    <span className="mt-2 line-clamp-2 block text-xs leading-relaxed text-slate-500">
                      {note.summary}
                    </span>
                  )}
                </span>
              </button>

              <span
                className={`w-fit shrink-0 rounded-full px-3 py-1 text-[10px] font-semibold capitalize ${getStatusStyle(note.processing_status)}`}
              >
                {note.processing_status}
              </span>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <select
                aria-label={`Category for ${note.title}`}
                disabled={saving}
                value={note.category ?? ""}
                onChange={(event) =>
                  void updateOrganisation(note, "category", event.target.value)
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-violet-300 disabled:opacity-50"
              >
                <option value="">Uncategorised</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              <select
                aria-label={`Project for ${note.title}`}
                disabled={saving}
                value={note.project ?? ""}
                onChange={(event) =>
                  void updateOrganisation(note, "project", event.target.value)
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-violet-300 disabled:opacity-50"
              >
                <option value="">No project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Related notes
                </span>

                {note.related_notes.map((id) => {
                  const related = notes.find((item) => item.id === id);

                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[10px] text-violet-700"
                    >
                      {related ? (
                        <button
                          type="button"
                          onClick={() => onOpen(related)}
                          className="max-w-36 truncate hover:underline"
                        >
                          {related.title}
                        </button>
                      ) : (
                        `Note #${id}`
                      )}
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void unlinkRelatedNote(note, id)}
                        aria-label={`Unlink note ${id}`}
                        className="font-bold text-violet-400 hover:text-red-600"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setLinkingNote(linkingNote === note.id ? null : note.id);
                    setRelatedNoteId("");
                  }}
                  className="rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-[10px] font-semibold text-slate-500 hover:border-violet-300 hover:text-violet-700"
                >
                  + Link note
                </button>
              </div>

              {linkingNote === note.id && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <select
                    value={relatedNoteId}
                    onChange={(event) => setRelatedNoteId(event.target.value)}
                    aria-label="Choose a related note"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-violet-300"
                  >
                    <option value="">Choose a note...</option>
                    {notes
                      .filter(
                        (item) =>
                          item.id !== note.id &&
                          !note.related_notes.includes(item.id),
                      )
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                  </select>

                  <button
                    type="button"
                    disabled={saving || !relatedNoteId}
                    onClick={() => void linkRelatedNote(note)}
                    className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    Link
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
