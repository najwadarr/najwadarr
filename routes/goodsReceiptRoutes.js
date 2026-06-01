const express = require("express");
const router = express.Router();

const {
  getAllGoodsReceipts,
  getGoodsReceiptById,
  createGoodsReceipt
} = require("../controllers/goodsReceiptController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getAllGoodsReceipts
);

router.get(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getGoodsReceiptById
);

router.post(
  "/",
  verifyToken,
  authorizeRoles("purchasing"),
  createGoodsReceipt
);

module.exports = router;
