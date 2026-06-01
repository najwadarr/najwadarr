const express = require("express");
const router = express.Router();

const {
  getAllPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder
} = require("../controllers/purchaseOrderController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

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
  createPurchaseOrder
);

module.exports = router;
