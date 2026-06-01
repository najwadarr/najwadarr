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

// Admin dan role approval (supervisor, finance, purchasing) bisa lihat riwayat approval
router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "supervisor", "finance", "purchasing"),
  getAllApprovals
);

// Hanya supervisor, finance, purchasing yang bisa approve pengajuan
router.post(
  "/:requestId/approve",
  verifyToken,
  authorizeRoles("supervisor", "finance", "purchasing"),
  validateApproveRequest,
  approveRequest
);

// Hanya supervisor, finance, purchasing yang bisa reject pengajuan
router.post(
  "/:requestId/reject",
  verifyToken,
  authorizeRoles("supervisor", "finance", "purchasing"),
  validateRejectRequest,
  rejectRequest
);

module.exports = router;