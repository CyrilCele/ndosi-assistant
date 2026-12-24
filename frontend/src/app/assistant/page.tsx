"use client";

import { useState, type FormEvent } from "react";
import AppShell from "@/components/app-shell";
import { apiRequest } from "@/lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type AssistantSource = {
  note_id: number;
  title: string;
  created_at: string;
  project: string | null;
  category: string | null;
  source_excerpt: string;
};

type AssistantResponse = {
  answer: string;
  sources: AssistantSource[];
  context_note_count: number;
};

const exampleQuestions = [
  "Give me a progress report based on my saved notes and tasks.",
  "What decisions have been made about the project?",
  "What recurring issues appear across my meetings?",
  "What outstanding actions need attention?",
];

export default function AssistantPage() {
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState<AssistantResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitQuestion(value: string) {
    const trimmedQuestion = value.trim();

    if (trimmedQuestion.length < 3 || loading) return;

    setQuestion(trimmedQuestion);

    setLoading(true);
    setError("");
    setResponse(null);

    try {
      const result = await apiRequest<AssistantResponse>(
        "/assistant/ask/",
        {
          method: "POST",
          body: JSON.stringify({ question: trimmedQuestion }),
        },
      );

      setResponse(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The assistant could not answer your question.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function askQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitQuestion(question);
  }

  return (
    <AppShell title="Assistant">
      <div className="mx-auto max-w-7xl space-y-8 px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
        <section className="relative overflow-hidden rounded-3xl bg-[#19172f] px-6 py-8 text-white shadow-[0_12px_35px_rgba(25,23,47,0.12)] sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-violet-200">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2M12 19v2M3 12h2M19 12h2" />
                <circle cx="12" cy="12" r="5" />
                <path strokeLinecap="round" d="M10 12h4m-2-2v4" />
              </svg>
            </div>

            <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200">
              Your workspace intelligence
            </p>
            <h2 className="mt-2 max-w-2xl text-2xl font-semibold leading-tight sm:text-3xl">
              Ask questions across your notes, decisions and tasks.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
              Find information from previous meetings, understand recurring
              issues and generate progress reports using your saved workspace.
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
          {/* LEFT: QUESTION */}
          <section className="min-w-0 rounded-3xl border border-[#e9e8f4] bg-white p-5 shadow-sm sm:p-7">
            <form onSubmit={askQuestion}>
              <label htmlFor="assistant-question" className="mb-3 block text-sm font-semibold text-[#19182d]">
                What would you like to know?
              </label>

              <textarea
                id="assistant-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                rows={6}
                maxLength={2000}
                minLength={3}
                required
                placeholder="For example: What decisions have we made about the product roadmap?"
                className="w-full resize-y rounded-2xl border border-slate-200 bg-[#fcfcfe] px-4 py-4 text-sm leading-7 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
              />

              <p className="mt-3 text-[11px] leading-5 text-slate-400">
                Answers use your saved notes and tasks. Maximum 2,000 characters.
              </p>

              <button
                type="submit"
                disabled={loading || question.trim().length < 3}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7157df] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6248cf] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Searching workspace..." : "Ask Ndosi Assistant →"}
              </button>
            </form>

            <div className="mt-7 border-t border-slate-100 pt-5">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Try asking
              </p>
              <div className="flex flex-col gap-2">
                {exampleQuestions.map((example) => (
                  <button
                    key={example}
                    type="button"
                    disabled={loading}
                    onClick={() => void submitQuestion(example)}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-left text-xs leading-5 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* RIGHT: ANSWER */}
          <section
            className="min-w-0 rounded-3xl border border-[#e9e8f4] bg-white p-5 shadow-sm sm:p-7 lg:min-h-[560px]"
            aria-live="polite"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3m0 12v3M3 12h3m12 0h3M5.64 5.64l2.12 2.12m8.48 8.48 2.12 2.12m0-12.72-2.12 2.12m-8.48 8.48-2.12 2.12" />
                    <circle cx="12" cy="12" r="4" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#19182d]">Ndosi Assistant</h3>
                  <p className="text-[11px] text-slate-400">Your workspace answers</p>
                </div>
              </div>
              {response && (
                <span className="rounded-full bg-violet-50 px-3 py-1.5 text-[10px] font-semibold text-violet-700">
                  {response.context_note_count} notes
                </span>
              )}
            </div>

            <div className="py-6">
              {loading ? (
                <div className="flex items-center gap-3 text-sm text-slate-500">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-200 border-t-violet-700" />
                  Reviewing your saved notes and tasks...
                </div>
              ) : error ? (
                <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
                  {error}
                </div>
              ) : response ? (
                <>
                  <div
                    className="
                      text-[14px] leading-8 text-slate-700
                      [&_h1]:mb-3 [&_h1]:text-xl [&_h1]:font-semibold
                      [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold
                      [&_h3]:font-semibold
                      [&_p]:mb-3
                      [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6
                      [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6
                      [&_li]:my-1 [&_strong]:font-semibold
                      [&_blockquote]:my-3 [&_blockquote]:border-l-2
                      [&_blockquote]:border-violet-300 [&_blockquote]:pl-4
                      [&_table]:w-full [&_table]:border-collapse
                      [&_td]:border [&_td]:border-slate-200 [&_td]:p-2
                      [&_th]:border [&_th]:border-slate-200 [&_th]:p-2
                      [&_hr]:my-4
                    "
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {response.answer}
                    </ReactMarkdown>
                  </div>

                  {response.sources.length > 0 && (
                    <div className="mt-7 border-t border-slate-100 pt-5">
                      <details>
                        <summary className="cursor-pointer text-xs font-semibold text-violet-700 hover:text-violet-900">
                          View {response.sources.length} supporting source{response.sources.length === 1 ? "" : "s"}
                        </summary>
                        <div className="mt-4 space-y-3">
                          {response.sources.map((source) => (
                            <article key={source.note_id} className="rounded-2xl border border-slate-200 bg-[#fcfcfe] p-4">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <h4 className="text-sm font-semibold text-[#19182d]">{source.title}</h4>
                                  <p className="mt-1 text-[11px] text-slate-400">
                                    {new Date(source.created_at).toLocaleDateString()}
                                  </p>
                                </div>
                                <span className="rounded-lg bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700">
                                  Note #{source.note_id}
                                </span>
                              </div>

                              {(source.project || source.category) && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {source.project && <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] text-indigo-700">{source.project}</span>}
                                  {source.category && <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] text-slate-600">{source.category}</span>}
                                </div>
                              )}

                              {source.source_excerpt && (
                                <blockquote className="mt-4 border-l-2 border-violet-300 pl-4 text-xs leading-6 text-slate-600">
                                  {source.source_excerpt}
                                </blockquote>
                              )}

                              <a href="/notes" className="mt-4 inline-block text-xs font-semibold text-violet-700 hover:text-violet-900">
                                Open notes workspace →
                              </a>
                            </article>
                          ))}
                        </div>
                      </details>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex min-h-[350px] flex-col items-center justify-center text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-500">
                    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5m-8 6 1.5-3H18a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a3 3 0 0 0 1 3Z" />
                    </svg>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#19182d]">Your answer will appear here</p>
                  <p className="mt-2 max-w-xs text-xs leading-6 text-slate-400">
                    Ask a question on the left to explore your saved notes, decisions and tasks.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
