const express = require("express"); // ambil express
const router = express.Router(); // bikin router baru

const { getProcurementReport } = require("../controllers/reportController"); // ambil controller laporan procurement
const verifyToken = require("../middleware/authMiddleware"); // ambil middleware cek token
const authorizeRoles = require("../middleware/roleMiddleware"); // ambil middleware cek role

// Hanya admin & finance yang bisa lihat laporan procurement
router.get(
  "/procurement",
  verifyToken, // cek token login
  authorizeRoles("admin", "finance"), // batasi role
  getProcurementReport // panggil controller
);

module.exports = router; // export router biar bisa dipakai di server.js