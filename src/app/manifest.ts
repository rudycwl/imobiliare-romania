import type { MetadataRoute } from "next";

/** „Instalează pe telefon” (Rudy 08.12.2026, punctul c): CheiaMea se poate adăuga pe ecranul telefonului, ca o aplicație. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CheiaMea – anunțuri imobiliare",
    short_name: "CheiaMea",
    description: "Apartamente, case, terenuri și spații, de vânzare și de închiriat, din toată țara.",
    lang: "ro",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0B2545",
    icons: [
      { src: "/brand/app/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/app/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
