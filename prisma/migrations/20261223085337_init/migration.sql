-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'INVESTOR');

-- CreateEnum
CREATE TYPE "TxType" AS ENUM ('DEPOSIT', 'WITHDRAWAL');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "currentBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CapitalTransaction" (
    "id" UUID NOT NULL,
    "investorId" UUID NOT NULL,
    "type" "TxType" NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "balanceBefore" DECIMAL(18,2) NOT NULL,
    "balanceAfter" DECIMAL(18,2) NOT NULL,
    "notes" TEXT,
    "transactionDate" TIMESTAMP(3) NOT NULL,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CapitalTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PnlEntry" (
    "id" UUID NOT NULL,
    "totalPnl" DECIMAL(18,2) NOT NULL,
    "poolBalanceBefore" DECIMAL(18,2) NOT NULL,
    "poolBalanceAfter" DECIMAL(18,2) NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PnlEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PnlAllocation" (
    "id" UUID NOT NULL,
    "pnlEntryId" UUID NOT NULL,
    "investorId" UUID NOT NULL,
    "balanceBefore" DECIMAL(18,2) NOT NULL,
    "sharePct" DECIMAL(10,6) NOT NULL,
    "allocatedPnl" DECIMAL(18,2) NOT NULL,
    "balanceAfter" DECIMAL(18,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PnlAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_isActive_idx" ON "User"("isActive");

-- CreateIndex
CREATE INDEX "CapitalTransaction_investorId_idx" ON "CapitalTransaction"("investorId");

-- CreateIndex
CREATE INDEX "CapitalTransaction_transactionDate_idx" ON "CapitalTransaction"("transactionDate");

-- CreateIndex
CREATE INDEX "CapitalTransaction_createdById_idx" ON "CapitalTransaction"("createdById");

-- CreateIndex
CREATE INDEX "PnlEntry_entryDate_idx" ON "PnlEntry"("entryDate");

-- CreateIndex
CREATE INDEX "PnlEntry_createdById_idx" ON "PnlEntry"("createdById");

-- CreateIndex
CREATE INDEX "PnlAllocation_investorId_idx" ON "PnlAllocation"("investorId");

-- CreateIndex
CREATE INDEX "PnlAllocation_pnlEntryId_idx" ON "PnlAllocation"("pnlEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "PnlAllocation_pnlEntryId_investorId_key" ON "PnlAllocation"("pnlEntryId", "investorId");

-- AddForeignKey
ALTER TABLE "CapitalTransaction" ADD CONSTRAINT "CapitalTransaction_investorId_fkey" FOREIGN KEY ("investorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapitalTransaction" ADD CONSTRAINT "CapitalTransaction_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PnlEntry" ADD CONSTRAINT "PnlEntry_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PnlAllocation" ADD CONSTRAINT "PnlAllocation_pnlEntryId_fkey" FOREIGN KEY ("pnlEntryId") REFERENCES "PnlEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PnlAllocation" ADD CONSTRAINT "PnlAllocation_investorId_fkey" FOREIGN KEY ("investorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
