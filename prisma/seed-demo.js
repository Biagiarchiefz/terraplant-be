// Data contoh untuk demo lokal. Aman dijalankan berulang: data yang sudah ada tidak diubah.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

// Database online wajib pakai password sendiri, karena situsnya bisa dibuka siapa saja.
const isLocal = process.env.DATABASE_URL?.includes("127.0.0.1");
const adminPassword = process.env.ADMIN_PASSWORD || (isLocal && "demo1234");
if (!adminPassword || (!isLocal && adminPassword.length < 10)) {
  throw new Error("Isi ADMIN_PASSWORD (minimal 10 karakter) untuk database online");
}

const prisma = new PrismaClient();
// "googleId @unique" membuat MongoDB menganggap semua user tanpa Google sebagai duplikat,
// jadi index-nya diganti: unik hanya untuk user yang punya googleId.
await prisma.$runCommandRaw({ dropIndexes: "User", index: "User_googleId_key" }).catch(() => {});
await prisma.$runCommandRaw({
  createIndexes: "User",
  indexes: [{
    key: { googleId: 1 },
    name: "User_googleId_key",
    unique: true,
    partialFilterExpression: { googleId: { $type: "string" } },
  }],
});

const userPassword = await bcrypt.hash("demo1234", 10);
const adminHash = await bcrypt.hash(adminPassword, 10);

for (const [nama, email, role] of [
  ["Admin Demo", "admin@demo.com", "admin"],
  ["User Demo", "user@demo.com", "user"],
]) {
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { nama, email, role, password: role === "admin" ? adminHash : userPassword },
  });
}

const plants = [
  ["Monstera Deliciosa", 150000, "indoor", "plants1.webp"],
  ["Ficus Lyrata", 185000, "indoor", "ficus.jpg"],
  ["Peace Lily", 95000, "indoor", "bunga.webp"],
  ["Lidah Mertua", 60000, "indoor", "plants1.webp"],
  ["Bougenville", 75000, "outdoor", "bunga.webp"],
  ["Kamboja Jepang", 120000, "outdoor", "bunga.webp"],
  ["Ficus Elastica", 110000, "outdoor", "ficus.jpg"],
  ["Palem Kuning", 90000, "outdoor", "plants1.webp"],
];

for (const [nama, harga, kategori, file] of plants) {
  const slug = nama.toLowerCase().replaceAll(" ", "-");
  await prisma.plant.upsert({
    where: { slug },
    update: {},
    create: {
      nama,
      slug,
      harga,
      kategori,
      stok: 20,
      deskripsi: `${nama} segar dan sehat, siap ditanam di rumah.`,
      gambar: [`/demo/${file}`],
    },
  });
}

console.log("users:", await prisma.user.count(), "plants:", await prisma.plant.count());
await prisma.$disconnect();
