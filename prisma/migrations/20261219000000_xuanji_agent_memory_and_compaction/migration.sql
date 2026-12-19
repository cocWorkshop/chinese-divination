-- Enable pg_trgm if permitted (gracefully skipped if role lacks superuser)
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

-- CreateTable: MasterCompactionCheckpoint
CREATE TABLE IF NOT EXISTS "MasterCompactionCheckpoint" (
    "userId" TEXT NOT NULL,
    "compactedUpToTurnIndex" INTEGER NOT NULL DEFAULT -1,
    "compactedUpToMessageId" TEXT,
    "rollingSummary" TEXT NOT NULL DEFAULT '',
    "anchorLedgerJson" TEXT NOT NULL DEFAULT '{}',
    "tokenEstimate" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterCompactionCheckpoint_pkey" PRIMARY KEY ("userId")
);

-- CreateTable: AgentMemory
CREATE TABLE IF NOT EXISTS "AgentMemory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "predicate" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "durability" DOUBLE PRECISION NOT NULL DEFAULT 0.7,
    "trustLevel" TEXT NOT NULL DEFAULT 'inferred_prose',
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validTo" TIMESTAMP(3),
    "supersededById" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provenanceMessageId" TEXT,
    "reinforcementCount" INTEGER NOT NULL DEFAULT 1,
    "lastAccessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userPinned" BOOLEAN NOT NULL DEFAULT false,
    "embedding" DOUBLE PRECISION[] DEFAULT ARRAY[]::DOUBLE PRECISION[],
    "embeddingModelId" TEXT,
    "keywords" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgentMemory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AgentMemory_userId_validTo_category_idx" ON "AgentMemory"("userId", "validTo", "category");
CREATE INDEX IF NOT EXISTS "AgentMemory_userId_subject_predicate_validTo_idx" ON "AgentMemory"("userId", "subject", "predicate", "validTo");
CREATE INDEX IF NOT EXISTS "AgentMemory_userId_updatedAt_idx" ON "AgentMemory"("userId", "updatedAt");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'MasterCompactionCheckpoint_userId_fkey'
  ) THEN
    ALTER TABLE "MasterCompactionCheckpoint"
      ADD CONSTRAINT "MasterCompactionCheckpoint_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'AgentMemory_userId_fkey'
  ) THEN
    ALTER TABLE "AgentMemory"
      ADD CONSTRAINT "AgentMemory_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
