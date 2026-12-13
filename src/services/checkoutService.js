import { prisma } from "../config/prismaConfig.js";
import { createTransaction } from "./midtransService.js";

export const checkoutPlant = async (userId, checkoutData) => {
  const { fullName, address, city, state, zipCode, phone, paymentMethod } =
    checkoutData;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  const carts = await prisma.cart.findMany({
    where: { userId },
  });

  if (carts.length === 0) {
    throw new Error("Cart kosong");
  }

  const plantIds = carts.map((c) => c.plantId);
  const plants = await prisma.plant.findMany({
    where: { id: { in: plantIds } },
  });

  let totalHarga = 0;

  const orderItemsData = carts.map((cart) => {
    const plant = plants.find((p) => p.id === cart.plantId);

    if (!plant) throw new Error("Produk tidak ditemukan");

    if (plant.stok < cart.qty) {
      throw new Error(`Stok ${plant.nama} tidak mencukupi`);
    }

    const subtotal = plant.harga * cart.qty;
    totalHarga += subtotal;

    return {
      plantId: plant.id,
      nama: plant.nama,
      harga: plant.harga,
      qty: cart.qty,
      gambar: plant.gambar[0] || "",
    };
  });

  // Buat Order dengan status "pembayaran" dulu, menunggu konfirmasi Midtrans
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        userId,
        fullName,
        address,
        city,
        state,
        zipCode,
        phone,
        paymentMethod,
        status: "pembayaran", // ✅ menunggu konfirmasi Midtrans
        totalHarga,
      },
    });

    await tx.orderItem.createMany({
      data: orderItemsData.map((item) => ({
        ...item,
        orderId: order.id,
      })),
    });

    return order;
  });

  const itemDetails = orderItemsData.map((item) => ({
    id: item.plantId,
    price: item.harga,
    quantity: item.qty,
    name: item.nama,
  }));

  const midtransData = await createTransaction({
    orderId: result.id,
    totalHarga,
    fullName,
    email: user.email,
    phone,
    itemDetails,
  });

  return {
    orderId: result.id,
    paymentToken: midtransData.token,
    redirectUrl: midtransData.redirect_url,
  };
};

export const updateOrderStatus = async (orderId, status) => {
  return await prisma.order.update({
    where: { id: orderId },
    data: { status },
  });
};

// Dipanggil setelah Midtrans konfirmasi pembayaran berhasil
export const finalizeOrder = async (orderId) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { userId: true, status: true },
  });

  if (!order) throw new Error("Order tidak ditemukan");

  // ✅ Guard: jika sudah difinalisasi sebelumnya, skip (hindari double decrement)
  if (order.status === "diproses") {
    console.log(`Order ${orderId} sudah difinalisasi, skip.`);
    return;
  }

  const orderItems = await prisma.orderItem.findMany({
    where: { orderId },
  });

  await prisma.$transaction(async (tx) => {
    // Kurangi stok tanaman
    for (const item of orderItems) {
      await tx.plant.update({
        where: { id: item.plantId },
        data: {
          stok: { decrement: item.qty },
        },
      });
    }

    // Kosongkan cart user
    await tx.cart.deleteMany({
      where: { userId: order.userId },
    });

    // ✅ Update status di dalam transaksi yang sama
    await tx.order.update({
      where: { id: orderId },
      data: { status: "diproses" },
    });
  });
};
