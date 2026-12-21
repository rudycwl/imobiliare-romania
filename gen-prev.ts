import sharp from "sharp";
import { writeFileSync, readFileSync } from "node:fs";
import { textPostare } from "./src/lib/postare-text";
const a = { id: 1845, titlu: "Apartament cu 2 Camere | 43 MP | Balcon | Etaj 1 | Floresti/Stejarului", tranzactie: "vanzare", tip: "apartament", pret: 76500, suprafata: 43, camere: 2, oras: "floresti", zona: "Stejarului", numeOras: "Florești", proprietarId: "x" };
const jpg = await sharp(readFileSync("/tmp/prev/1845.webp")).rotate().resize(1080, 1350, { fit: "cover" }).jpeg({ quality: 85, mozjpeg: true }).toBuffer();
writeFileSync("/tmp/prev/1845.jpg", jpg);
writeFileSync("/tmp/prev/texte.json", JSON.stringify({ fb: textPostare(a, "facebook", "https://cheiamea.ro"), ig: textPostare(a, "instagram", "https://cheiamea.ro") }));
