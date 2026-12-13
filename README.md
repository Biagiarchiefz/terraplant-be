# 🪴 TerraPlant — Backend

REST API untuk TerraPlant, aplikasi e-commerce tanaman hias. API ini menangani autentikasi, katalog, keranjang, checkout, pembayaran, pesanan, dan kebutuhan admin.

Antarmuka web-nya ada di [terraplant-fe](https://github.com/Biagiarchiefz/terraplant-fe).

- **API:** https://terraplant-be.vercel.app
- **Dokumentasi Swagger:** https://terraplant-be.vercel.app/api-docs

## Fitur

- **Autentikasi:** registrasi, login email, login Google, JWT (berlaku 1 hari), password di-hash dengan bcrypt
- **Tanaman:** CRUD dengan unggah gambar ke Cloudinary dan slug otomatis
- **Keranjang:** tambah, lihat, ubah jumlah, hapus
- **Checkout:** cek stok, pembuatan pesanan, token pembayaran Midtrans Snap (sandbox)
- **Notifikasi pembayaran:** verifikasi signature Midtrans, lalu memperbarui status, mengurangi stok, dan mengosongkan keranjang
- **Pesanan:** riwayat, detail, dan konfirmasi diterima
- **Admin:** kelola status pesanan, kelola pengguna dan role, lima tanaman terlaris

## Tech Stack

| Kebutuhan | Teknologi |
|---|---|
| Runtime dan framework | Node.js (ES Modules), Express 4 |
| Database | MongoDB Atlas |
| ORM | Prisma 6 |
| Autentikasi | jsonwebtoken, bcryptjs, google-auth-library |
| Validasi | Yup |
| Unggah file | Multer, Cloudinary |
| Pembayaran | midtrans-client |
| Dokumentasi API | swagger-jsdoc, swagger-ui-express |
| Deployment | Vercel |

## Struktur Folder

```
prisma/          schema database
src/
├── config/      koneksi Prisma
├── controllers/ menangani request dan response
├── services/    logika bisnis dan akses database
├── routes/      definisi endpoint
├── middlewares/ autentikasi, admin, unggah file
├── docs/        spesifikasi Swagger
└── utils/       JWT, slug, Cloudinary, Google
```

## Endpoint

| Method | Endpoint | Fungsi | Akses |
|---|---|---|---|
| POST | `/api/auth/register` | registrasi | publik |
| POST | `/api/auth/login` | login | publik |
| POST | `/api/auth/google-login` | login Google | publik |
| GET | `/api/auth/me` | profil | login |
| GET | `/api/plants` | daftar tanaman | publik |
| GET | `/api/plants/:id` | detail tanaman | login |
| POST | `/api/plants` | tambah tanaman | admin |
| PUT, DELETE | `/api/plants/:id` | ubah dan hapus tanaman | admin |
| POST | `/api/cart/add` | tambah ke keranjang | login |
| GET | `/api/cart/:userId` | isi keranjang | login |
| PUT, DELETE | `/api/cart/:id` | ubah dan hapus item | login |
| POST | `/api/checkout` | buat pesanan | login |
| POST | `/api/checkout/notification` | notifikasi Midtrans | signature Midtrans |
| GET | `/api/orders` | pesanan saya | login |
| GET | `/api/orders/:id` | detail pesanan | login |
| PATCH | `/api/orders/:id/complete` | pesanan diterima | login |
| GET | `/api/admin/orders` | semua pesanan | admin |
| GET | `/api/admin/orders/:id` | detail pesanan | admin |
| PATCH | `/api/admin/orders/:id/status` | ubah status | admin |
| GET | `/api/admin/users` | daftar pengguna | admin |
| PATCH | `/api/admin/users/:id/role` | ubah role | admin |
| DELETE | `/api/admin/users/:id` | hapus pengguna | admin |
| GET | `/api/admin/dashboard/top-selling-plant` | tanaman terlaris | admin |

## Model Data

`User`, `Plant`, `Cart`, `Order`, dan `OrderItem`. Detailnya ada di [prisma/schema.prisma](prisma/schema.prisma).

Status pesanan: `pembayaran`, `diproses`, `dikirim`, `selesai`, `dibatalkan`.

## Menjalankan di Lokal

Siapkan Node.js 20 atau lebih baru, serta MongoDB (Atlas, atau lokal yang berjalan sebagai replica set).

```bash
git clone https://github.com/Biagiarchiefz/terraplant-be.git
cd terraplant-be
npm install
```

Buat file `.env`:

```env
PORT=8001
DATABASE_URL=<connection string MongoDB, termasuk nama database>
JWT_SECRET=<string acak yang panjang>
CLOUDNAME=<cloud name Cloudinary>
CLOUDKEY=<api key Cloudinary>
CLOUDPSSWORD=<api secret Cloudinary>
GOOGLE_CLIENT_ID=<client id Google OAuth>
MIDTRANS_SERVER_KEY=<server key Midtrans sandbox>
MIDTRANS_CLIENT_KEY=<client key Midtrans sandbox>
```

Lalu jalankan:

```bash
npm run dev
```

API berjalan di `http://localhost:8001`, dan dokumentasinya di `http://localhost:8001/api-docs`.

Untuk database lokal yang masih kosong, data contoh bisa diisi dengan `node prisma/seed-demo.js`. Jangan jalankan skrip ini pada database produksi.

Midtrans tidak bisa mengirim notifikasi pembayaran ke `localhost`, jadi status pesanan di lokal tidak berubah otomatis.
