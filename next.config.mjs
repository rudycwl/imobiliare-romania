/** @type {import('next').NextConfig} */
const nextConfig = {
  // Importul în masă al agențiilor trimite un fișier CSV de până la 3 MB (implicit, Next primește doar 1 MB).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // /anunturi nu există; lista de anunțuri e pe /cautare (Rudy, 29.11.2026). Redirecționare permanentă, păstrează parametrii.
  async redirects() {
    return [{ source: "/anunturi", destination: "/cautare", permanent: true }];
  },
};

export default nextConfig;
