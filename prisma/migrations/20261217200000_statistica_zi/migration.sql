-- Vizualizări și apăsări pe „Sună”, pe zile (raportul lunar pentru agenții).
CREATE TABLE "StatisticaZi" (
    "anuntId" INTEGER NOT NULL,
    "zi" DATE NOT NULL,
    "vizualizari" INTEGER NOT NULL DEFAULT 0,
    "telefon" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "StatisticaZi_pkey" PRIMARY KEY ("anuntId","zi")
);
CREATE INDEX "StatisticaZi_zi_idx" ON "StatisticaZi"("zi");
ALTER TABLE "StatisticaZi" ADD CONSTRAINT "StatisticaZi_anuntId_fkey" FOREIGN KEY ("anuntId") REFERENCES "Anunt"("id") ON DELETE CASCADE ON UPDATE CASCADE;
