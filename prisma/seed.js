const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const bca = await prisma.wallet.create({
    data: { name: "BCA Tabungan", currency: "IDR" },
  });
  const cash = await prisma.wallet.create({
    data: { name: "Cash", currency: "IDR" },
  });

  await prisma.transaction.createMany({
    data: [
      { amount: 5000000, type: "income",  category: "salary",    date: new Date("2025-01-05"), walletId: bca.id },
      { amount: 45000,   type: "expense", category: "food",      date: new Date("2025-01-06"), walletId: bca.id },
      { amount: 25000,   type: "expense", category: "transport", date: new Date("2025-01-07"), walletId: bca.id },
      { amount: 80000,   type: "expense", category: "food",      date: new Date("2025-01-10"), walletId: bca.id },
      { amount: 500000,  type: "income",  category: "freelance", date: new Date("2025-01-15"), walletId: bca.id },
      { amount: 200000,  type: "income",  category: "salary",    date: new Date("2025-01-05"), walletId: cash.id },
      { amount: 30000,   type: "expense", category: "food",      date: new Date("2025-01-08"), walletId: cash.id },
    ],
  });

  console.log("Seed selesai!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
