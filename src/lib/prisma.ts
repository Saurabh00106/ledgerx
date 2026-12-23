import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaSchemaHash?: string;
};

function currentSchemaHash() {
  try {
    return createHash("sha1")
      .update(readFileSync(path.join(process.cwd(), "prisma/schema.prisma")))
      .digest("hex");
  } catch {
    return "unknown";
  }
}

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

function getPrismaClient() {
  const schemaHash = currentSchemaHash();

  if (globalForPrisma.prisma && globalForPrisma.prismaSchemaHash === schemaHash) {
    return globalForPrisma.prisma;
  }

  if (globalForPrisma.prisma) {
    void globalForPrisma.prisma.$disconnect();
  }

  const client = createPrismaClient();

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
    globalForPrisma.prismaSchemaHash = schemaHash;
  }

  return client;
}

export const prisma = getPrismaClient();
