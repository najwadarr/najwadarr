const express = require("express");
const router = express.Router();

const {
  getAllVendors,
  getVendorById,
  createVendor,
  updateVendor,
  deleteVendor
} = require("../controllers/vendorController");
const {
  validateCreateVendor,
  validateUpdateVendor
} = require("../validators/vendorValidator");


const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Admin dan purchasing bisa melihat vendor
router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getAllVendors
);

router.get(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  getVendorById
);

// Admin dan purchasing bisa menambah vendor
router.post(
  "/",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  validateCreateVendor,
  createVendor
);

// Admin dan purchasing bisa update vendor
router.put(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "purchasing"),
  validateUpdateVendor,
  updateVendor
);

// Hanya admin bisa hapus vendor
router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("admin"),
  deleteVendor
);

module.exports = router;
