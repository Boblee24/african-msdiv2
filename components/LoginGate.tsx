"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginGate() {
  const router = useRouter();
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

    router.refresh();
  }

  return (
    <main className="min-h-screen bg-ocean-deepest px-6 py-10 text-text-primary flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-teal-bright/25 bg-ocean-surface/90 p-8 shadow-2xl shadow-black/30 backdrop-blur">
        <p className="label-mono text-teal-bright">TEAM PREVIEW</p>
        <h1 className="mt-3 font-display text-3xl font-semibold">Enter the shared access code</h1>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          This prototype is currently being shared with your development team. Use the code provided by the owner.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label htmlFor="access-code" className="block text-sm font-medium text-text-secondary">Access code</label>
          <input
            id="access-code"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter shared code"
            className="w-full rounded-lg border border-teal-bright/30 bg-ocean-mid px-4 py-3 text-sm text-text-primary outline-none focus:border-teal-bright"
            required
          />

          {error ? <p className="text-sm text-red-400">{error}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-bright px-4 py-3 text-sm font-semibold text-ocean-deepest transition hover:bg-teal-bright/90 disabled:opacity-60"
          >
            {loading ? "Checking..." : "Unlock portal"}
          </button>
        </form>
      </div>
    </main>
  );
}
