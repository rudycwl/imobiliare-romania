"use client";

import { useEffect } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { CHEIE_REINCARCARE, eEroareVersiuneVeche, poateReincarca } from "@/lib/versiune-noua";

const inter = Inter({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-inter" });

/**
 * Pagina „Ceva n-a mers”: trimite eroarea adminilor și îi lasă vizitatorului butonul „Încearcă din nou”.
 * 16.12.2026: mutată din app/error.tsx în global-error.tsx. Bucata JS a lui error.tsx, încărcată după celelalte,
 * făcea React să refacă toată pagina la prima afișare (eroarea React #418, ~20% din încărcări pe site).
 * global-error înlocuiește tot layout-ul, așa că are antetul cu sigla aici.
 */
export default function EroareGlobala({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // După o publicare: pagina deschisă cere fișiere din versiunea veche → o reîncărcăm o dată, fără să raportăm.
    if (eEroareVersiuneVeche(error)) {
      try {
        if (poateReincarca(sessionStorage.getItem(CHEIE_REINCARCARE), Date.now())) {
          sessionStorage.setItem(CHEIE_REINCARCARE, String(Date.now()));
          location.reload();
          return;
        }
      } catch {}
    }
    // Erorile de pe server (au digest) le-a raportat deja serverul, cu detalii complete.
    if (error.digest) return;
    fetch("/api/eroare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mesaj: error.message || "eroare", unde: location.pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [error]);
  return (
    <html lang="ro" className={inter.variable}>
      <body>
        <header className="header">
          <div className="container header-inner">
            <a href="/" className="logo">
              <svg className="logo-icon" viewBox="0 0 80 80" aria-hidden="true">
                <circle cx="40" cy="40" r="40" fill="#0B2545" />
                <g transform="translate(40 37) scale(0.9) translate(-40 -40)">
                  <path d="M40 16 L64 36 V64 H16 V36 Z" fill="#F97316" stroke="#F97316" strokeWidth="4" strokeLinejoin="round" />
                  <circle cx="40" cy="42" r="7" fill="#0B2545" />
                  <path d="M36.5 45 h7 l2.5 12 h-12 z" fill="#0B2545" />
                </g>
              </svg>
              <span>Cheia<span className="logo-accent">Mea</span></span>
            </a>
          </div>
        </header>
        <main className="container">
    <div className="ingust">
      <h1>Ceva n-a mers</h1>
      <p>Ne pare rău, pagina nu s-a putut afișa. Am fost anunțați automat și ne uităm.</p>
      <p>
        <button type="button" onClick={reset}>Încearcă din nou</button> <a href="/">sau mergi la prima pagină</a>
      </p>
    </div>
        </main>
      </body>
    </html>
  );
}
