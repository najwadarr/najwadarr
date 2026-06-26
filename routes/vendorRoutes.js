const express = require("express"); // ambil express
const router = express.Router(); // bikin router baru

const {
  getAllVendors,
  getVendorById,
  createVendor,
  updateVendor,
  deleteVendor
} = require("../controllers/vendorController"); // ambil controller vendor
const {
  validateCreateVendor,
  validateUpdateVendor
} = require("../validators/vendorValidator"); // ambil validator vendor

const verifyToken = require("../middleware/authMiddleware"); // ambil middleware cek token
const authorizeRoles = require("../middleware/roleMiddleware"); // ambil middleware cek role

// Admin dan purchasing bisa melihat vendor
router.get(
  "/",
  verifyToken, // cek token login
  authorizeRoles("admin", "purchasing"), // batasi role yang boleh akses
  getAllVendors // panggil controller ambil semua vendor
);

router.get(
  "/:id",
  verifyToken, // cek token login
  authorizeRoles("admin", "purchasing"), // batasi role yang boleh akses
  getVendorById // panggil controller ambil vendor berdasarkan id
);

// Admin dan purchasing bisa menambah vendor
router.post(
  "/",
  verifyToken, // cek token login
  authorizeRoles("admin", "purchasing"), // batasi role yang boleh tambah vendor
  validateCreateVendor, // validasi data sebelum tambah vendor
  createVendor // panggil controller buat vendor
);

// Admin dan purchasing bisa update vendor
router.put(
  "/:id",
  verifyToken, // cek token login
  authorizeRoles("admin", "purchasing"), // batasi role yang boleh update vendor
  validateUpdateVendor, // validasi data sebelum update vendor
  updateVendor // panggil controller update vendor
);

// Hanya admin bisa hapus vendor
router.delete(
  "/:id",
  verifyToken, // cek token login
  authorizeRoles("admin"), // hanya admin yang boleh hapus vendor
  deleteVendor // panggil controller hapus vendor
);

module.exports = router; // export router biar bisa dipakai di server.js