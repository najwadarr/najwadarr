const express = require("express");
const router = express.Router();

const {
  getAllApprovals,
  approveRequest,
  rejectRequest
} = require("../controllers/approvalController_new");

const {
  validateApproveRequest,
  validateRejectRequest
} = require("../validators/approvalValidator");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const auditLog = require("../middleware/auditMiddleware");

router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "supervisor", "finance", "purchasing"),
  getAllApprovals
);

router.post(
  "/:requestId/approve",
  verifyToken,
  authorizeRoles("supervisor", "finance", "purchasing"),
  validateApproveRequest,
  auditLog(
    "APPROVE", "procurement_request",
    (req) => req.params.requestId,
    (req) => `${req.user?.role} menyetujui pengajuan ID ${req.params.requestId}`
  ),
  approveRequest
);

router.post(
  "/:requestId/reject",
  verifyToken,
  authorizeRoles("supervisor", "finance", "purchasing"),
  validateRejectRequest,
  auditLog(
    "REJECT", "procurement_request",
    (req) => req.params.requestId,
    (req) => `${req.user?.role} menolak pengajuan ID ${req.params.requestId}`
  ),
  rejectRequest
);

module.exports = router;