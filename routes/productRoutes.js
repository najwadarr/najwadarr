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

router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getAllProducts
);

router.get(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getProductById
);

router.post(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  createProduct
);

router.put(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  updateProduct
);

router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  deleteProduct
);

module.exports = router;
