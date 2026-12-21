"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { login, register, saveAuthTokens } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";

type AuthFormProps = {
  mode: "login" | "register";
};

function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-lg font-bold text-white shadow-lg shadow-violet-500/25">
        N
      </span>
      <span>
        <span className="block text-lg font-bold tracking-tight text-white">
          Ndosi Assistant
        </span>
        <span className="block text-[10px] font-semibold tracking-[0.2em] text-violet-300">
          PERSONAL AI OPERATIONS
        </span>
      </span>
    </Link>
  );
}

function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  required = true,
  minLength,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-[13px] font-semibold text-slate-700"
      >
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      />
    </div>
  );
}

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { completeLogin } = useAuth();
  const isRegister = mode === "register";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = isRegister
        ? await register({
            email,
            first_name: firstName,
            last_name: lastName,
            password,
          })
        : await login(email, password);

      saveAuthTokens(result);
      completeLogin();
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-[1.02fr_0.98fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#111326] px-12 py-10 lg:flex lg:flex-col xl:px-16">
        <div className="pointer-events-none absolute -left-40 top-20 h-[460px] w-[460px] rounded-full bg-violet-600/20 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-indigo-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:52px_52px]" />

        <div className="relative z-10">
          <Brand />
        </div>

        <div className="relative z-10 my-auto max-w-xl py-16">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-3.5 py-2 text-xs font-medium text-violet-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            Your work, with more clarity
          </div>

          <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight text-white xl:text-5xl">
            Turn scattered thoughts into{" "}
            <span className="bg-gradient-to-r from-violet-300 to-indigo-300 bg-clip-text text-transparent">
              meaningful action.
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-7 text-slate-400">
            Bring your notes, meeting outcomes and ideas into one focused
            workspace. Let AI organise the details while you stay in control.
          </p>

          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  WORKSPACE PREVIEW
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  From notes to next steps
                </p>
              </div>
              <span className="rounded-lg bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-emerald-300">
                AI ASSISTED
              </span>
            </div>

            <div className="mt-6 space-y-3">
              <div className="rounded-xl border border-white/10 bg-[#191b35] p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.7">
                      <path d="M7 3.75h7l4 4v12.5H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z" />
                      <path d="M14 3.75v4h4M8.5 12h7M8.5 15.5h7" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white">
                      Planning meeting notes
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Summary and decisions extracted
                    </p>
                  </div>
                  <span className="text-xs text-emerald-300">Ready</span>
                </div>
              </div>

              <div className="ml-5 flex items-center gap-3 border-l border-dashed border-violet-400/40 py-1 pl-5">
                <span className="h-5 w-px bg-violet-400/40" />
                <span className="text-xs text-slate-500">
                  Reviewed and approved by you
                </span>
              </div>

              <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-400/15 text-violet-200">
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.7">
                      <path d="m5 12.5 4.2 4.2L19 7" />
                      <path d="M21 12a9 9 0 1 1-4.2-7.6" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white">
                      Action items organised
                    </p>
                    <p className="mt-1 text-xs text-violet-200/60">
                      Clear owners, priorities and due dates
                    </p>
                  </div>
                  <span className="text-xs font-medium text-violet-200">
                    Tracked
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-9 grid grid-cols-3 gap-5 border-t border-white/10 pt-7">
            <div>
              <p className="text-sm font-semibold text-white">One workspace</p>
              <p className="mt-1 text-xs text-slate-500">Notes and tasks</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Human review</p>
              <p className="mt-1 text-xs text-slate-500">You stay in control</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">AI powered</p>
              <p className="mt-1 text-xs text-slate-500">Less manual sorting</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500">
          <span>Ndosi Assistant</span>
          <span>Clarity for the work ahead.</span>
        </div>
      </section>

      <section className="flex min-h-screen flex-col bg-[#fbfbfd] px-5 py-7 sm:px-10 lg:bg-white lg:px-12 xl:px-20">
        <div className="lg:hidden">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 font-bold text-white">
              N
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Ndosi Assistant
            </span>
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <div className="mb-9">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">
              {isRegister ? "Get started" : "Your workspace awaits"}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              {isRegister ? "Create your account" : "Welcome back"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isRegister
                ? "Set up your personal workspace and bring your ideas into focus."
                : "Sign in to pick up where you left off."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field
                  id="firstName"
                  label="First name"
                  value={firstName}
                  onChange={setFirstName}
                  placeholder="Your first name"
                  autoComplete="given-name"
                />
                <Field
                  id="lastName"
                  label="Last name"
                  value={lastName}
                  onChange={setLastName}
                  placeholder="Your last name"
                  autoComplete="family-name"
                />
              </div>
            )}

            <Field
              id="email"
              label="Email address"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              autoComplete="email"
            />

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-[13px] font-semibold text-slate-700"
                >
                  Password
                </label>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 pr-20 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-3 my-auto h-9 px-2 text-xs font-semibold text-slate-500 transition hover:text-violet-700"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {isRegister && (
                <p className="mt-2 text-xs text-slate-400">
                  Use at least 8 characters.
                </p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/15 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-600/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create your account"
                  : "Sign in to your workspace"}
              {!loading && (
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 transition group-hover:translate-x-0.5">
                  <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Ndosi Assistant
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <p className="text-center text-sm text-slate-500">
            {isRegister
              ? "Already have an account?"
              : "New to Ndosi Assistant?"}{" "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-semibold text-violet-700 transition hover:text-violet-900"
            >
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>

          <p className="mt-10 text-center text-xs leading-5 text-slate-400">
            Your personal workspace for turning information into action.
          </p>
        </div>

        <footer className="mx-auto w-full max-w-md text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} Ndosi Assistant
        </footer>
      </section>
    </main>
  );
}
