ALTER TABLE "UserSettings"
    ADD COLUMN "useLastAccount" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "useLastCategory" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "defaultExpenseCategoryId" TEXT,
    ADD COLUMN "defaultIncomeCategoryId" TEXT;
