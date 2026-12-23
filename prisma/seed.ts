import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const ACCOUNTS = [
  {
    fullName: "Saurabh Pandey",
    mobile: "+919800000001",
    password: "Saurabh@5204",
    role: "ADMIN" as const,
  },
  {
    fullName: "Anjani Kumar",
    mobile: "+919800000002",
    password: "Anjani@123",
    role: "INVESTOR" as const,
  },
  {
    fullName: "Prabhat Sharma",
    mobile: "+919800000003",
    password: "Prabhat@123",
    role: "INVESTOR" as const,
  },
];

async function main() {
  for (const account of ACCOUNTS) {
    const passwordHash = await hash(account.password, 12);
    const existing = await prisma.user.findFirst({
      where: { fullName: { equals: account.fullName, mode: "insensitive" } },
    });

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName: account.fullName,
          passwordHash,
          role: account.role,
          isActive: true,
        },
      });
    } else {
      await prisma.user.create({
        data: {
          fullName: account.fullName,
          mobile: account.mobile,
          passwordHash,
          role: account.role,
          currentBalance: 0,
          isActive: true,
        },
      });
    }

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
