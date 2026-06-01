const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { db } = require("../config/db");

// ===============================
// REGISTER USER
// ===============================
exports.register = async (req, res) => {
  try {
    const { name, email, password, role_id } = req.body;

    if (!name || !email || !password || !role_id) {
      return res.status(400).json({
        message: "Name, email, password, and role_id are required"
      });
    }

    if (typeof name !== "string" || name.trim() === "") {
      return res.status(400).json({
        message: "Name must be a non-empty string"
      });
    }

    if (typeof email !== "string") {
      return res.status(400).json({
        message: "Email must be a string"
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Email format is invalid. Please use format: example@gmail.com"
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password must be a string with minimum 6 characters"
      });
    }

    const roleIdNumber = Number(role_id);

    if (
      !Number.isInteger(roleIdNumber) ||
      roleIdNumber <= 0
    ) {
      return res.status(400).json({
        message: "Role ID must be a positive integer"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const sql = `
      INSERT INTO users (name, email, password, role_id)
      VALUES (?, ?, ?, ?)
    `;

    const [result] = await db().query(sql, [
      name.trim(),
      email.toLowerCase(),
      hashedPassword,
      roleIdNumber
    ]);

    res.status(201).json({
      message: "User registered successfully",
      userId: result.insertId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    res.status(500).json({
      message: "Register failed",
      error: error.message
    });
  }
};

// ===============================
// LOGIN USER
// ===============================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const sql = `
      SELECT 
        users.id, 
        users.name, 
        users.email, 
        users.password, 
        roles.name AS role
      FROM users
      JOIN roles ON users.role_id = roles.id
      WHERE users.email = ?
    `;

    const [results] = await db().query(sql, [email.toLowerCase()]);

    if (results.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const user = results[0];

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid password"
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1h"
      }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Login failed",
      error: error.message
    });
  }
};

// ===============================
// PROFILE
// ===============================
exports.profile = (req, res) => {
  res.json({
    message: "Profile accessed successfully",
    user: req.user
  });
};

// ===============================
// GET ALL USERS
// ===============================
exports.getAllUsers = async (req, res) => {
  try {
    const sql = `
      SELECT 
        users.id, 
        users.name, 
        users.email, 
        roles.name AS role, 
        users.created_at
      FROM users
      JOIN roles ON users.role_id = roles.id
      ORDER BY users.id ASC
    `;

    const [results] = await db().query(sql);

    res.json({
      message: "Users retrieved successfully",
      data: results
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get users",
      error: error.message
    });
  }
};

// ===============================
// GET USER BY ID
// ===============================
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const sql = `
      SELECT 
        users.id, 
        users.name, 
        users.email, 
        roles.name AS role, 
        users.created_at
      FROM users
      JOIN roles ON users.role_id = roles.id
      WHERE users.id = ?
    `;

    const [results] = await db().query(sql, [id]);

    if (results.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json({
      message: "User retrieved successfully",
      data: results[0]
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get user",
      error: error.message
    });
  }
};

// ===============================
// UPDATE USER
// ===============================
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role_id } = req.body;

    if (!name || !email || !role_id) {
      return res.status(400).json({
        message: "Name, email, and role_id are required"
      });
    }

    const roleIdNumber = Number(role_id);

    if (!Number.isInteger(roleIdNumber) || roleIdNumber <= 0) {
      return res.status(400).json({
        message: "Role ID must be a positive integer"
      });
    }

    const sql = `
      UPDATE users
      SET name = ?, email = ?, role_id = ?
      WHERE id = ?
    `;

    const [result] = await db().query(sql, [
      name.trim(),
      email.toLowerCase(),
      roleIdNumber,
      id
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json({
      message: "User updated successfully"
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    res.status(500).json({
      message: "Failed to update user",
      error: error.message
    });
  }
};

// ===============================
// DELETE USER
// ===============================
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const sql = "DELETE FROM users WHERE id = ?";

    const [result] = await db().query(sql, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json({
      message: "User deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete user",
      error: error.message
    });
  }
};

// ===============================
// GET ALL ROLES
// ===============================
exports.getAllRoles = async (req, res) => {
  try {
    const sql = "SELECT id, name FROM roles ORDER BY id ASC";

    const [results] = await db().query(sql);

    res.json({
      message: "Roles retrieved successfully",
      data: results
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get roles",
      error: error.message
    });
  }
};