"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { acordMarketing, acordTerti, citesteAlegere, ID_GA4, ID_PIXEL, masoara } from "@/lib/masurare";

type Fereastra = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: ((...a: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; version?: string; callMethod?: (...a: unknown[]) => void; push?: unknown } ; _fbq?: unknown };

function script(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function pornesteGa4() {
  const w = window as Fereastra;
  if (!/^G-/.test(ID_GA4) || w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function () { (w.dataLayer as unknown[]).push(arguments); };
  w.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  w.gtag("js", new Date());
  w.gtag("config", ID_GA4);
  script(`https://www.googletagmanager.com/gtag/js?id=${ID_GA4}`);
}

function pornestePixel() {
  const w = window as Fereastra;
  if (!/^\d+$/.test(ID_PIXEL) || w.fbq) return;
  // Codul standard Meta, scris fără eval: coada de comenzi până se încarcă fbevents.js.
  const f = function (...a: unknown[]) {
    if (f.callMethod) f.callMethod(...a);
    else f.queue!.push(a);
  } as NonNullable<Fereastra["fbq"]>;
  f.push = f;
  f.loaded = true;
  f.version = "2.0";
  f.queue = [];
  w.fbq = f;
  w._fbq = f;
  script("https://connect.facebook.net/en_US/fbevents.js");
  w.fbq("init", ID_PIXEL);
  w.fbq("track", "PageView");
}

/** Încarcă GA4 / pixelul doar după acord; urmărește schimbarea paginii și evenimentele din linkuri (?bun-venit=1, ?nou=1). */
export function Masurare() {
  const cale = usePathname();
  const q = useSearchParams();
  const prima = useRef(true);

  useEffect(() => {
    const aplica = () => {
      // Panoul de administrare nu intră în statistici (vizitele lui Rudy, 15.12.2026).
      if (window.location.pathname.startsWith("/admin")) return;
      const a = citesteAlegere();
      if (acordTerti(a)) pornesteGa4();
      if (acordMarketing(a)) pornestePixel();
    };
    aplica();
    window.addEventListener("cm-consimtamant", aplica);
    return () => window.removeEventListener("cm-consimtamant", aplica);
  }, []);

  useEffect(() => {
    // Prima afișare o numără fiecare script singur; la navigările din site, pixelul are nevoie de PageView (GA4 le vede singur).
    if (prima.current) prima.current = false;
    else (window as Fereastra).fbq?.("track", "PageView");
    // O singură dată pe pagină (un refresh nu mai numără încă o dată).
    const odata = (cheie: string, f: () => void) => {
      try {
        if (sessionStorage.getItem(cheie)) return;
        sessionStorage.setItem(cheie, "1");
      } catch {}
      f();
    };
    if (q.get("bun-venit") === "1") odata("m-inreg", () => masoara("inregistrare"));
    const anunt = cale.match(/^\/(?:cont\/)?anunt\/(\d+)/)?.[1];
    if (q.get("nou") === "1" && anunt) odata(`m-anunt-${anunt}`, () => masoara("anunt_publicat"));
  }, [cale, q]);

  return null;
}
