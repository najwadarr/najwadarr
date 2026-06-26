const express = require("express");
const router = express.Router();

const {
  getAllPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder
} = require("../controllers/purchaseOrderController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const auditLog = require("../middleware/auditMiddleware");

router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getAllPurchaseOrders
);

router.get(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getPurchaseOrderById
);

router.post(
  "/",
  verifyToken,
  authorizeRoles("purchasing"),
  auditLog(
    "CREATE", "purchase_order",
    (req, body) => body?.purchaseOrderId || null,
    (req, body) => `Purchasing membuat PO ${body?.poNumber || ""} untuk procurement ID ${req.body?.procurement_id}`
  ),
  createPurchaseOrder
);

module.exports = router;