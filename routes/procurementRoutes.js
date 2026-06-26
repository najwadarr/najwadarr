const express = require("express");
const router = express.Router();

const {
  getAllProcurements,
  getProcurementById,
  createProcurement,
  updateProcurement,
  deleteProcurement,
  getTrackingById
} = require("../controllers/procurementController");

const {
  validateCreateProcurement,
  validateUpdateProcurement
} = require("../validators/procurementValidator");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const auditLog = require("../middleware/auditMiddleware");

router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "requester", "supervisor", "finance", "purchasing"),
  getAllProcurements
);

router.get(
  "/:id/tracking",
  verifyToken,
  authorizeRoles("admin", "requester", "supervisor", "finance", "purchasing"),
  getTrackingById
);

router.get(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "requester", "supervisor", "finance", "purchasing"),
  getProcurementById
);

router.post(
  "/",
  verifyToken,
  authorizeRoles("requester"),
  validateCreateProcurement,
  auditLog(
    "CREATE", "procurement_request",
    (req, body) => body?.data?.id || null,
    (req, body) => `Requester membuat pengajuan: ${body?.data?.item_name || ""}`
  ),
  createProcurement
);

router.put(
  "/:id",
  verifyToken,
  authorizeRoles("requester"),
  validateUpdateProcurement,
  auditLog(
    "UPDATE", "procurement_request",
    (req) => req.params.id,
    (req) => `Requester mengubah pengajuan ID ${req.params.id}`
  ),
  updateProcurement
);

router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("requester"),
  auditLog(
    "DELETE", "procurement_request",
    (req) => req.params.id,
    (req) => `Requester menghapus pengajuan ID ${req.params.id}`
  ),
  deleteProcurement
);

module.exports = router;