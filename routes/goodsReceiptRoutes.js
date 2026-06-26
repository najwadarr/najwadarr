const express = require("express");
const router = express.Router();

const {
  getAllGoodsReceipts,
  getGoodsReceiptById,
  createGoodsReceipt
} = require("../controllers/goodsReceiptController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const auditLog = require("../middleware/auditMiddleware");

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
  auditLog(
    "CREATE", "goods_receipt",
    (req, body) => body?.receiptId || null,
    (req, body) => `Purchasing mencatat penerimaan barang untuk PO ID ${req.body?.po_id}`
  ),
  createGoodsReceipt
);

module.exports = router;