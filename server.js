const express = require("express"); // ambil express buat bikin server
const cors = require("cors"); // ambil cors biar API bisa diakses dari frontend
require("dotenv").config(); // baca isi file .env

const { initDb } = require("./config/db"); // ambil fungsi buat koneksi database

const authRoutes = require("./routes/authRoutes"); // ambil route auth
const vendorRoutes = require("./routes/vendorRoutes"); // ambil route vendor
const procurementRoutes = require("./routes/procurementRoutes"); // ambil route procurement
const approvalRoutes = require("./routes/approvalRoutes"); // ambil route approval
const productRoutes = require("./routes/productRoutes"); // ambil route product
const purchaseOrderRoutes = require("./routes/purchaseOrderRoutes"); // ambil route purchase order
const goodsReceiptRoutes = require("./routes/goodsReceiptRoutes"); // ambil route goods receipt
const reportRoutes = require("./routes/reportRoutes"); // ambil route report

const app = express(); // bikin aplikasi express

app.use(cors()); // aktifin cors
app.use(express.json()); // biar server bisa baca JSON dari request

app.use("/api/auth", authRoutes); // route untuk auth/login/register
app.use("/api/vendors", vendorRoutes); // route untuk vendor
app.use("/api/procurements", procurementRoutes); // route untuk procurement
app.use("/api/approvals", approvalRoutes); // route untuk approval
app.use("/api/products", productRoutes); // route untuk product
app.use("/api/purchase-orders", purchaseOrderRoutes); // route untuk purchase order
app.use("/api/goods-receipt", goodsReceiptRoutes); // route untuk goods receipt
app.use("/api/reports", reportRoutes); // route untuk report/laporan

app.get("/", (req, res) => { // route utama buat cek server jalan
  res.send("Procurement Approval API is running"); // kirim teks kalau server aktif
});

// Global error handler
app.use((err, req, res, next) => { // handler error global
  console.error("Error:", err.message); // tampilkan error di terminal
  res.status(err.status || 500).json({ // kirim respon error
    message: err.message || "Internal server error", // pesan error
    error: process.env.NODE_ENV === "development" ? err : {} // detail error kalau mode development
  });
});

const PORT = process.env.PORT || 5000; // ambil port dari .env atau pakai 5000

// Start server dengan inisialisasi DB
(async () => { // fungsi langsung jalan buat start server
  try {
    await initDb(); // konek ke database dulu
    app.listen(PORT, () => { // jalankan server
      console.log(`✓ Server running on port ${PORT}`); // info server jalan
      console.log(`Open in browser: http://localhost:${PORT}`); // info link server
    });
  } catch (error) { // kalau gagal start server
    console.error("Failed to start server:", error); // tampilkan error
    process.exit(1); // hentikan program
  }
})();