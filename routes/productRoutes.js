const express = require("express");
const router = express.Router();

const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} = require("../controllers/productController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Admin, purchasing, dan requester bisa lihat semua produk
router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing", "requester"),
  getAllProducts
);

// Admin, purchasing, dan requester bisa lihat detail produk per id
router.get(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing", "requester"),
  getProductById
);

// Admin & purchasing bisa buat produk baru
router.post(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  createProduct
);

// Admin & purchasing bisa update produk
router.put(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  updateProduct
);

// Admin & purchasing bisa hapus produk
router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  deleteProduct
);

module.exports = router;