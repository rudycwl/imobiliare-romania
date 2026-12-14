import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { Atribuire, SetariCookie } from "@/components/Atribuire";
import { Masurare } from "@/components/Masurare";
import { BaraAnunt } from "@/components/BaraAnunt";
import "./globals.css";

// Fontul se descarcă la build și se servește de pe serverul nostru: vizitatorii nu mai trimit adresa IP la Google (GDPR).
const inter = Inter({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-inter" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cheiamea.ro";

/** Orașele din subsol: cele mai mari; toate reședințele de județ sunt pe prima pagină și pe /harta. */
const ORASE_SUBSOL: [string, string][] = [
  ["/bucuresti", "București"], ["/cluj/cluj-napoca", "Cluj-Napoca"], ["/iasi/iasi", "Iași"], ["/timis/timisoara", "Timișoara"],
  ["/constanta/constanta", "Constanța"], ["/brasov/brasov", "Brașov"], ["/dolj/craiova", "Craiova"], ["/galati/galati", "Galați"],
];

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "CheiaMea – anunțuri imobiliare din toată țara", template: "%s | CheiaMea" },
  description: "CheiaMea: apartamente, case, terenuri și spații comerciale de vânzare și de închiriat în toate județele și orașele României.",
  applicationName: "CheiaMea",
  openGraph: { siteName: "CheiaMea", locale: "ro_RO", type: "website" },
  // Pinterest: revendicarea cheiamea.ro pe profilul pinterest.com/cheiamearo (30.10.2026)
  other: { "p:domain_verify": "88d35b4b5b12ad0449ad3e8d41e88e7f" },
  // Google Search Console: verificarea cheiamea.ro pe contul cheiamearo@gmail.com (09.12.2026)
  verification: { google: "3BCYBWgQndo7afExqj595tU15XADK84dHNsfS2TVEgU" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={inter.variable}>
      <body>
        <Atribuire />
        <Suspense fallback={null}>
          <Masurare />
        </Suspense>
        <BaraAnunt />
        <header className="header">
          <div className="container header-inner">
            <Link href="/" className="logo">
              <svg className="logo-icon" viewBox="0 0 80 80" aria-hidden="true">
                <circle cx="40" cy="40" r="40" fill="#0B2545" />
                {/* Rudy 14.12.2026: casa centrată în cerc (mutată puțin în sus, 90%). */}
                <g transform="translate(40 37) scale(0.9) translate(-40 -40)">
                  <path d="M40 16 L64 36 V64 H16 V36 Z" fill="#F97316" stroke="#F97316" strokeWidth="4" strokeLinejoin="round" />
                  <circle cx="40" cy="42" r="7" fill="#0B2545" />
                  <path d="M36.5 45 h7 l2.5 12 h-12 z" fill="#0B2545" />
                </g>
              </svg>
              <span>Cheia<span className="logo-accent">Mea</span></span>
            </Link>
            <nav>
              <Link href="/cautare">Caută</Link>
              <Link href="/harta">Hartă</Link>
              <Link href="/pentru-agentii">Pentru agenții</Link>
              <Link href="/pentru-dezvoltatori">Pentru dezvoltatori</Link>
              <Link href="/cont/autentificare">Contul meu</Link>
              <Link href="/cont/anunt-nou" className="buton">+ Adaugă anunț</Link>
            </nav>
          </div>
        </header>
        <nav className="bara-profesionisti" aria-label="Pentru profesioniști">
          <Link href="/pentru-agentii">Pentru agenții</Link>
          <Link href="/pentru-dezvoltatori">Pentru dezvoltatori</Link>
        </nav>
        <main className="container">{children}</main>
        <footer className="footer">
          <div className="container muted subsol">
            {/* Subsolul pe coloane (Rudy, 08.12.2026: „footerul sitetului este dezorganizat”). */}
            <div className="subsol-coloane">
              <div className="subsol-marca">
                <strong>CheiaMea</strong>
                <p>Anunțuri imobiliare din toată țara: apartamente, case, terenuri și spații, de vânzare și de închiriat.</p>
                <p className="subsol-urmareste">
                  <span className="subsol-urmareste-titlu">Urmărește-ne pe:</span>
                  <a href="https://www.facebook.com/profile.php?id=61595984848998" target="_blank" rel="noopener noreferrer" aria-label="CheiaMea pe Facebook" title="Facebook">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" /><path d="M13.2 19v-6.1h2l.3-2.4h-2.3V9c0-.7.2-1.2 1.2-1.2h1.2V5.7c-.2 0-1-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.8H8.8v2.4h2v6.1z" fill="#0B2545" /></svg>
                  </a>
                  <a href="https://www.instagram.com/cheiamea.ro/" target="_blank" rel="noopener noreferrer" aria-label="CheiaMea pe Instagram" title="Instagram">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="none" stroke="currentColor" strokeWidth="2.2" /><circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" strokeWidth="2.2" /><circle cx="17.6" cy="6.4" r="1.4" fill="currentColor" /></svg>
                  </a>
                  <a href="https://www.pinterest.com/cheiamearo/" target="_blank" rel="noopener noreferrer" aria-label="CheiaMea pe Pinterest" title="Pinterest">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" /><path d="M12.4 5.5c-3.6 0-5.4 2.6-5.4 4.7 0 1.3.5 2.4 1.5 2.8.2.1.3 0 .4-.2l.1-.6c.1-.2 0-.3-.1-.5-.3-.4-.5-.9-.5-1.6 0-2.1 1.6-3.9 4.1-3.9 2.2 0 3.5 1.4 3.5 3.2 0 2.4-1.1 4.4-2.6 4.4-.9 0-1.5-.7-1.3-1.6.2-1.1.7-2.2.7-2.9 0-.7-.4-1.2-1.1-1.2-.9 0-1.6.9-1.6 2.2 0 .8.3 1.3.3 1.3l-1.1 4.6c-.3 1.4 0 3 0 3.2 0 .1.1.1.2 0 .1-.1 1-1.3 1.3-2.5l.5-2c.3.5 1 .9 1.9.9 2.5 0 4.2-2.3 4.2-5.3 0-2.3-2-4.5-4.9-4.5z" fill="#0B2545" /></svg>
                  </a>
                </p>
              </div>
              <nav aria-label="Caută">
                <h2>Caută</h2>
                <Link href="/cautare">Toate anunțurile</Link>
                <Link href="/harta">Caută pe hartă</Link>
                <Link href="/proiecte">Proiecte noi</Link>
                <Link href="/indice-preturi">Prețuri pe cartiere</Link>
                <Link href="/agentii">Agenții imobiliare</Link>
              </nav>
              <nav aria-label="Orașe">
                <h2>Orașe</h2>
                {ORASE_SUBSOL.map(([href, nume]) => (
                  <Link key={href} href={href}>{nume}</Link>
                ))}
              </nav>
              <nav aria-label="Ghiduri">
                <h2>Ghiduri</h2>
                <Link href="/legislatie">Legislație</Link>
                <Link href="/impozite-locale">Impozite locale</Link>
                <Link href="/calculatoare">Calculatoare</Link>
                <h2>Profesioniști</h2>
                <Link href="/pentru-agentii">Pentru agenții</Link>
                <Link href="/pentru-dezvoltatori">Pentru dezvoltatori</Link>
                <Link href="/preturi">Prețuri</Link>
              </nav>
              <nav aria-label="Legal">
                <h2>Legal</h2>
                <Link href="/termeni">Termeni și condiții</Link>
                <Link href="/confidentialitate">Confidențialitate și cookie-uri</Link>
                <SetariCookie />
                <Link href="/anulare-rambursare">Anulare și rambursare</Link>
                <Link href="/livrare">Livrare</Link>
                <Link href="/retragere">Retragere din contract</Link>
                <Link href="/contact">Contact</Link>
              </nav>
            </div>
            {/* Rudy, 08.12.2026: siglele în dreapta, NETOPIA ultima (prima de la dreapta). Linkul SAL nu mergea (anpc.ro nu răspunde):
                acum duce la platforma ANPC de reclamații SAL, care răspunde. Sigla SAL o cere Ordinul ANPC 449/2022. Sigla „Soluționarea online a litigiilor” (platforma ODR a UE, închisă) scoasă: „scoate”. */}
            <div className="subsol-plati">
              <a href="https://reclamatiisal.anpc.ro/" target="_blank" rel="nofollow noopener noreferrer" className="anpc">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/anpc-sal.svg" alt="ANPC - Soluționarea alternativă a litigiilor" width={250} height={50} />
              </a>
              {/* Rudy 14.12.2026: sigla partenerului AVBS (credite ipotecare), lângă celelalte; NETOPIA rămâne prima din dreapta. */}
              <a href="https://avbs.ro/" target="_blank" rel="noopener noreferrer" className="avbs" title="Partener credite ipotecare: AVBS Broker de Credite">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/avbs.svg" alt="AVBS Broker de Credite – partener credite ipotecare" width={115} height={40} />
              </a>
              <a href="https://netopia-payments.com" target="_blank" rel="noopener noreferrer" className="netopia">
                {/* Sigla oficială din contul NETOPIA → Identitate vizuală (id-ul e al punctului de vânzare CheiaMea). */}
                <picture>
                  <source media="(prefers-color-scheme: dark)" srcSet="https://mny.ro/np-white-0.svg?id=170227" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://mny.ro/np-black-0.svg?id=170227" alt="NETOPIA Payments" width={160} height={32} />
                </picture>
              </a>
            </div>
            <p className="small">
              {/* Rudy 14.12.2026: rămâne doar „© 2026 CheiaMea”; „Urmărește-ne pe:” cu iconițele stă sub textul CheiaMea, în locul linkurilor vechi. Datele firmei rămân în Contact, Termeni și Confidențialitate. */}
              © 2026 CheiaMea
            </p>
          </div>
        </footer>
        <nav className="bara-mobil" aria-label="Navigare rapidă">
          <Link href="/">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v10H3z" /></svg>Acasă
          </Link>
          <Link href="/cautare">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>Caută
          </Link>
          <Link href="/cont/anunt-nou" className="adauga">
            <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>Adaugă
          </Link>
          <Link href="/cont/favorite">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>Favorite
          </Link>
          <Link href="/cont">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>Cont
          </Link>
        </nav>
      </body>
    </html>
  );
}
