const express = require("express"); // ambil express
const router = express.Router(); // bikin router baru

const {
  register,
  login,
  profile,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getAllRoles
} = require("../controllers/authController"); // ambil controller auth

const verifyToken = require("../middleware/authMiddleware"); // ambil middleware cek token
const authorizeRoles = require("../middleware/roleMiddleware"); // ambil middleware cek role

router.post("/register", register); // route buat daftar user
router.post("/login", login); // route buat login user

router.get("/profile", verifyToken, profile); // route buat lihat profile, harus login dulu

// Admin bisa ambil semua roles (untuk membantu registrasi user baru)
router.get("/roles", verifyToken, authorizeRoles("admin"), getAllRoles); // route ambil semua role, khusus admin

// Admin bisa akses dan kelola semua user
router.get("/users", verifyToken, authorizeRoles("admin"), getAllUsers); // route ambil semua user
router.get("/users/:id", verifyToken, authorizeRoles("admin"), getUserById); // route ambil user berdasarkan id
router.put("/users/:id", verifyToken, authorizeRoles("admin"), updateUser); // route update user berdasarkan id
router.delete("/users/:id", verifyToken, authorizeRoles("admin"), deleteUser); // route hapus user berdasarkan id

module.exports = router; // export router biar bisa dipakai di server.js