import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-24">
      <h1 className="site-serif text-5xl">Esta página no está.</h1>
      <Link href="/" className="mt-6 inline-block text-sm underline-offset-2 hover:underline">Volver al inicio</Link>
    </main>
  );
}
