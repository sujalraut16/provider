import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          404
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">
          Report not found
        </h1>
        <p className="mt-3 text-slate-600">
          This public report may have expired or never existed.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white"
        >
          Create a report
        </Link>
      </div>
    </main>
  );
}
