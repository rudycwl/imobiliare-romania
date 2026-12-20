"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cerePozaAgent, confirmaPozaAgent, stergePozaAgent, type Acces } from "./actiuni";

const LATURA = 480;

/** Decupează poza pătrat (mijlocul, puțin mai sus, unde e fața) și o micșorează, înainte de încărcare. */
async function patrat(f: File): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: "from-image" });
  const l = Math.min(img.width, img.height);
  const c = document.createElement("canvas");
  c.width = c.height = Math.min(LATURA, l);
  c.getContext("2d")!.drawImage(img, (img.width - l) / 2, (img.height - l) * 0.25, l, l, 0, 0, c.width, c.height);
  const webp = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.85));
  if (webp && webp.type === "image/webp") return webp;
  return (await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.88)))!;
}

export function PozaAgent({ acces, nume, anunturi, poza, link }: { acces: Acces; nume: string; anunturi?: string; poza: string | null; link?: string }) {
  const router = useRouter();
  const [stare, setStare] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState<{ ok?: string; eroare?: string }>({});

  async function ruleaza(text: string, f: () => Promise<string>) {
    setStare(text);
    setMesaj({});
    try {
      setMesaj({ ok: await f() });
      router.refresh();
    } catch (e) {
      setMesaj({ eroare: e instanceof Error ? e.message : "Nu a mers. Încearcă din nou." });
    }
    setStare(null);
  }

  const incarca = (f: File | undefined) =>
    f &&
    ruleaza("Se încarcă…", async () => {
      const blob = await patrat(f).catch(() => {
        throw new Error("Fișierul nu e o poză pe care o putem citi. Alege un JPG sau PNG.");
      });
      const r = await cerePozaAgent(acces, nume, blob.type, blob.size);
      if (r.eroare) throw new Error(r.eroare);
      const put = await fetch(r.url!, { method: "PUT", body: blob, headers: { "Content-Type": blob.type } });
      if (!put.ok) throw new Error("Încărcarea a eșuat. Încearcă din nou.");
      const c = await confirmaPozaAgent(acces, nume, r.cheie!);
      if (c.eroare) throw new Error(c.eroare);
      return "Poza a fost salvată.";
    });

  return (
    <>
      {poza ? (
        // eslint-disable-next-line @next/next/no-img-element -- poza vine direct din stocare
        <img className="avatar" src={poza} alt={`Poza agentului ${nume}`} />
      ) : (
        <div className="avatar" style={{ background: "#64748b" }} aria-hidden>{nume[0]}</div>
      )}
      <div className="date-agent">
        <strong>{nume}</strong>
        {anunturi && <div className="muted small">{anunturi}</div>}
        <div className="butoane-agent">
          <label className="buton">
            {stare ?? (poza ? "Schimbă poza" : "Adaugă poza")}
            <input type="file" accept="image/*" hidden disabled={!!stare} aria-label={`Poza pentru ${nume}`} onChange={(e) => { incarca(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {poza && (
            <button type="button" className="secundar" disabled={!!stare} onClick={() => ruleaza("Se șterge…", async () => {
              const r = await stergePozaAgent(acces, nume);
              if (r.eroare) throw new Error(r.eroare);
              return "Poza a fost ștearsă.";
            })}>Șterge</button>
          )}
          {link && (
            <button type="button" className="secundar" disabled={!!stare} onClick={() => navigator.clipboard.writeText(link).then(
              () => setMesaj({ ok: "Link copiat. Trimite-l agentului; e valabil 30 de zile." }),
              () => setMesaj({ eroare: `Copiază linkul de aici: ${link}` }),
            )}>Copiază linkul pentru agent</button>
          )}
        </div>
        {mesaj.ok && <p className="succes small" role="status">{mesaj.ok}</p>}
        {mesaj.eroare && <p className="eroare small" role="alert">{mesaj.eroare}</p>}
      </div>
    </>
  );
}
