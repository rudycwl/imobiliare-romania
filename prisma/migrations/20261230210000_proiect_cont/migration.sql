-- Contul dezvoltatorului pe pagina de proiect (doar adăugare de coloană, fără să atingă datele existente).
ALTER TABLE "Proiect" ADD COLUMN "utilizatorId" TEXT;
CREATE INDEX "Proiect_utilizatorId_idx" ON "Proiect"("utilizatorId");
ALTER TABLE "Proiect" ADD CONSTRAINT "Proiect_utilizatorId_fkey" FOREIGN KEY ("utilizatorId") REFERENCES "Utilizator"("id") ON DELETE SET NULL ON UPDATE CASCADE;
