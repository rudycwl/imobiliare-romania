import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pagina nu a fost găsită", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <h1>Pagina nu a fost găsită</h1>
      <p><Link href="/">Înapoi la pagina principală</Link></p>
    </>
  );
}
