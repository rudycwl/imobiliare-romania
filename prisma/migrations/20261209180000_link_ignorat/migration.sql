-- Linkurile anunțurilor șterse definitiv de agenție: preluarea automată de pe site nu le mai aduce.
CREATE TABLE "LinkIgnorat" (
    "id" SERIAL NOT NULL,
    "proprietarId" TEXT NOT NULL,
    "link" TEXT NOT NULL,
    "creatLa" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LinkIgnorat_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LinkIgnorat_proprietarId_link_key" ON "LinkIgnorat"("proprietarId", "link");
ALTER TABLE "LinkIgnorat" ADD CONSTRAINT "LinkIgnorat_proprietarId_fkey" FOREIGN KEY ("proprietarId") REFERENCES "Utilizator"("id") ON DELETE CASCADE ON UPDATE CASCADE;
