const express = require("express");
const router = express.Router();

const { getProcurementReport } = require("../controllers/reportController");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.get(
  "/procurement",
  verifyToken,
  authorizeRoles("admin", "finance"),
  getProcurementReport
);

module.exports = router;
