"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function PreviewLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const response = await fetch("/api/preview/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.error ?? "Unable to unlock the preview.");
      setLoading(false);
      return;
    }

    router.replace(nextPath);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ocean-deepest px-6 py-16">
      <div className="w-full max-w-md rounded-2xl border border-[rgba(14,165,233,0.22)] bg-[rgba(6,13,26,0.9)] p-8 shadow-2xl shadow-[rgba(2,132,199,0.18)]">
        <p className="label-mono mb-4 text-teal-bright">TEAM PREVIEW ACCESS</p>
        <h1 className="font-display text-3xl font-semibold text-text-primary">
          Unlock the African MSDI preview
        </h1>
        <p className="mt-3 text-sm leading-7 text-text-secondary">
          Only approved collaborators can view this prototype. Enter the password shared with your team.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block text-sm font-medium text-text-secondary" htmlFor="preview-password">
            Preview password
            <input
              id="preview-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-lg border border-[rgba(148,163,184,0.25)] bg-[rgba(15,23,42,0.8)] px-4 py-3 text-sm text-text-primary outline-none focus:border-teal-bright"
              placeholder="Enter team password"
              required
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-[rgba(248,113,113,0.35)] bg-[rgba(127,29,29,0.2)] px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg border border-teal-bright/40 bg-teal-bright/10 px-4 py-3 text-sm font-semibold text-text-primary transition hover:bg-teal-bright/20 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? "Checking password..." : "Unlock preview"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function PreviewLoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-ocean-deepest px-6 py-16" />}> 
      <PreviewLoginContent />
    </Suspense>
  );
}
