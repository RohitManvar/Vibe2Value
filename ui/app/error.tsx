"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-3xl font-semibold tracking-tight">This page hit a problem</h1>
      <p className="text-muted">Your shortlist is saved in this browser. Try loading the page again.</p>
      <button onClick={reset} className="rounded-lg bg-action px-5 py-3 font-medium text-on-action">Try again</button>
    </main>
  );
}
