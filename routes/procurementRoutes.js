const express = require("express");
const router = express.Router();

const {
  getAllProcurements,
  getProcurementById,
  createProcurement,
  updateProcurement,
  deleteProcurement
} = require("../controllers/procurementController");

const {
  validateCreateProcurement,
  validateUpdateProcurement
} = require("../validators/procurementValidator");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Admin bisa lihat semua, requester lihat miliknya sendiri, approver lihat semua
router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "requester", "supervisor", "finance", "purchasing"),
  getAllProcurements
);

// Detail pengajuan
router.get(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "requester", "supervisor", "finance", "purchasing"),
  getProcurementById
);

// Requester membuat pengajuan dengan validasi
router.post(
  "/",
  verifyToken,
  authorizeRoles("requester"),
  validateCreateProcurement,
  createProcurement
);

// Requester update pengajuan miliknya sendiri dengan validasi
router.put(
  "/:id",
  verifyToken,
  authorizeRoles("requester"),
  validateUpdateProcurement,
  updateProcurement
);

// Requester hapus pengajuan miliknya sendiri
router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("requester"),
  deleteProcurement
);

module.exports = router;