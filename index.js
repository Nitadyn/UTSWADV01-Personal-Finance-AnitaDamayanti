// index.js
// UTS — Web Advanced Development · Personal Finance API
// Nama: Anita Damayanti
// NIM: 24110400004

const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();
const PORT = 3000;

app.use(express.json());

// 1A - GET /wallets
app.get("/wallets", async (req, res) => {
  try {
    const wallets = await prisma.wallet.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json(wallets);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 1B - POST /wallets
app.post("/wallets", async (req, res) => {
  try {
    const { name, currency } = req.body;
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "name wajib diisi" });
    }
    const wallet = await prisma.wallet.create({
      data: { name: name.trim(), currency: currency ?? "IDR" },
    });
    res.status(201).json(wallet);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 1C - DELETE /wallets/:id
app.delete("/wallets/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const wallet = await prisma.wallet.findUnique({ where: { id } });
    if (!wallet) return res.status(404).json({ error: "Wallet tidak ditemukan" });
    await prisma.transaction.deleteMany({ where: { walletId: id } });
    await prisma.wallet.delete({ where: { id } });
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2A - GET /wallets/:id/transactions
app.get("/wallets/:id/transactions", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const wallet = await prisma.wallet.findUnique({ where: { id } });
    if (!wallet) return res.status(404).json({ error: "Wallet tidak ditemukan" });
    const transactions = await prisma.transaction.findMany({
      where: { walletId: id },
      orderBy: { date: "desc" },
    });
    res.status(200).json(transactions);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2B - POST /wallets/:id/transactions
app.post("/wallets/:id/transactions", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const wallet = await prisma.wallet.findUnique({ where: { id } });
    if (!wallet) return res.status(404).json({ error: "Wallet tidak ditemukan" });
    const { amount, type, category, date, note } = req.body;
    if (!amount || !type || !category || !date)
      return res.status(400).json({ error: "amount, type, category, dan date wajib diisi" });
    if (type !== "income" && type !== "expense")
      return res.status(400).json({ error: 'type harus "income" atau "expense"' });
    if (amount <= 0)
      return res.status(400).json({ error: "amount harus lebih dari 0" });
    const transaction = await prisma.transaction.create({
      data: { amount, type, category, date: new Date(date), note: note ?? null, walletId: id },
    });
    res.status(201).json(transaction);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2C - DELETE /transactions/:id (+ BONUS)
app.delete("/transactions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: { wallet: { select: { name: true } } },
    });
    if (!transaction) return res.status(404).json({ error: "Transaksi tidak ditemukan" });
    await prisma.transaction.delete({ where: { id } });
    res.status(200).json({ deleted: transaction });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 3A - GET /wallets/:id/balance
app.get("/wallets/:id/balance", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const wallet = await prisma.wallet.findUnique({ where: { id } });
    if (!wallet) return res.status(404).json({ error: "Wallet tidak ditemukan" });
    const transactions = await prisma.transaction.findMany({ where: { walletId: id } });
    let totalIncome = 0;
    let totalExpense = 0;
    for (const t of transactions) {
      if (t.type === "income") totalIncome += t.amount;
      else totalExpense += t.amount;
    }
    res.status(200).json({
      walletId: id,
      walletName: wallet.name,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 3B - GET /wallets/:id/summary
app.get("/wallets/:id/summary", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const wallet = await prisma.wallet.findUnique({ where: { id } });
    if (!wallet) return res.status(404).json({ error: "Wallet tidak ditemukan" });
    const transactions = await prisma.transaction.findMany({ where: { walletId: id } });
    const groups = {};
    for (const t of transactions) {
      if (!groups[t.category]) {
        groups[t.category] = { transactions: [], income: 0, expense: 0 };
      }
      groups[t.category].transactions.push(t);
      if (t.type === "income") groups[t.category].income += 1;
      else groups[t.category].expense += 1;
    }
    const summary = Object.entries(groups).map(([category, data]) => {
      const count = data.transactions.length;
      const totalAmount = data.transactions.reduce((sum, t) => sum + t.amount, 0);
      const avgAmount = parseFloat((totalAmount / count).toFixed(2));
      return {
        category,
        count,
        totalAmount,
        avgAmount,
        types: { income: data.income, expense: data.expense },
      };
    });
    res.status(200).json({ walletId: id, walletName: wallet.name, summary });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
