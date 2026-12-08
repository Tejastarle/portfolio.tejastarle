import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <span className="mono text-xs text-gold">404</span>
      <h1 className="display mt-4 text-6xl text-paper">Page not found.</h1>
      <p className="mt-4 max-w-sm text-sm text-dim">This route doesn&apos;t exist.</p>
      <Link href="/" className="btn btn-primary mt-8">
        Back to portfolio
      </Link>
    </main>
  );
}
