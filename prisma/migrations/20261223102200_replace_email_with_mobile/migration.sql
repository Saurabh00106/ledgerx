-- AlterTable
ALTER TABLE "User" ADD COLUMN "mobile" TEXT;

UPDATE "User"
SET "mobile" = CASE
  WHEN "email" = 'saurabh.pandey@ledgerx.local' THEN '+919800000001'
  WHEN "email" = 'anjani.kumar@ledgerx.local' THEN '+919800000002'
  WHEN "email" = 'prabhat.sharma@ledgerx.local' THEN '+919800000003'
  ELSE NULL
END;

WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY "createdAt") AS n
  FROM "User"
  WHERE "mobile" IS NULL
)
UPDATE "User" AS u
SET "mobile" = '+9198' || LPAD(numbered.n::text, 8, '0')
FROM numbered
WHERE u.id = numbered.id;

ALTER TABLE "User" ALTER COLUMN "mobile" SET NOT NULL;

DROP INDEX "User_email_key";

ALTER TABLE "User" DROP COLUMN "email";

CREATE UNIQUE INDEX "User_mobile_key" ON "User"("mobile");
