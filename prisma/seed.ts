import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizeIndianMobile } from "../src/lib/mobile";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

async function main() {
  const existingCount = await prisma.user.count();
  if (existingCount > 0) {
    console.log("Users already exist. Seed skipped so current accounts stay unchanged.");
    return;
  }

  const accounts = [
    {
      fullName: requiredEnv("SEED_ADMIN_NAME"),
      mobile: requiredEnv("SEED_ADMIN_MOBILE"),
      password: requiredEnv("SEED_ADMIN_PASSWORD"),
      role: "ADMIN" as const,
    },
    {
      fullName: requiredEnv("SEED_INVESTOR_ONE_NAME"),
      mobile: requiredEnv("SEED_INVESTOR_ONE_MOBILE"),
      password: requiredEnv("SEED_INVESTOR_ONE_PASSWORD"),
      role: "INVESTOR" as const,
    },
    {
      fullName: requiredEnv("SEED_INVESTOR_TWO_NAME"),
      mobile: requiredEnv("SEED_INVESTOR_TWO_MOBILE"),
      password: requiredEnv("SEED_INVESTOR_TWO_PASSWORD"),
      role: "INVESTOR" as const,
    },
  ];

  for (const account of accounts) {
    const mobile = normalizeIndianMobile(account.mobile);
    if (!mobile) {
      throw new Error(`Invalid mobile number for ${account.fullName}`);
    }

    await prisma.user.create({
      data: {
        fullName: account.fullName,
        mobile,
        passwordHash: await hash(account.password, 12),
        role: account.role,
        currentBalance: 0,
        isActive: true,
      },
    });

    console.log(`Seeded ${account.role.toLowerCase()}: ${account.fullName}`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
