const express = require("express");
const router = express.Router();

const {
  register,
  login,
  profile,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getAllRoles
} = require("../controllers/authController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.post("/register", register);
router.post("/login", login);

router.get("/profile", verifyToken, profile);

// Admin bisa ambil semua roles (untuk membantu registrasi user baru)
router.get("/roles", verifyToken, authorizeRoles("admin"), getAllRoles);

// Admin bisa akses dan kelola semua user
router.get("/users", verifyToken, authorizeRoles("admin"), getAllUsers);
router.get("/users/:id", verifyToken, authorizeRoles("admin"), getUserById);
router.put("/users/:id", verifyToken, authorizeRoles("admin"), updateUser);
router.delete("/users/:id", verifyToken, authorizeRoles("admin"), deleteUser);

module.exports = router;