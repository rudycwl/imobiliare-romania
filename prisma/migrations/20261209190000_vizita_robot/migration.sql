-- Rudy 09.12.2026: „la pagina de statistici, filtreaza botii, nu sunt interesat de situatii false si neclare”.
ALTER TABLE "Vizita" ADD COLUMN "robot" BOOLEAN NOT NULL DEFAULT false;
-- Vizitele vechi: calculator cu Linux (servere, roboți, verificări automate – oamenii reali pe Linux desktop sunt foarte puțini)
-- și browser nerecunoscut.
UPDATE "Vizita" SET "robot" = true WHERE ("dispozitiv" = 'Calculator' AND "sistem" = 'Linux') OR "browser" = 'altul';
CREATE INDEX "Vizita_robot_creatLa_idx" ON "Vizita"("robot", "creatLa");
