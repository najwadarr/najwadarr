const { db } = require("../config/db");

// ===============================
// GET ALL VENDORS
// ===============================
exports.getAllVendors = async (req, res) => {
  try {
    const sql = "SELECT * FROM vendors ORDER BY id ASC";
    const [results] = await db().query(sql);

    res.json({
      message: "Daftar vendor berhasil diambil",
      data: results,
      count: results.length
    });
  } catch (error) {
    console.error("Error in getAllVendors:", error);
    res.status(500).json({
      message: "Gagal mengambil data vendor",
      error: error.message
    });
  }
};

// ===============================
// GET VENDOR BY ID
// ===============================
exports.getVendorById = async (req, res) => {
  try {
    const { id } = req.params;
    const sql = "SELECT * FROM vendors WHERE id = ?";
    const [results] = await db().query(sql, [id]);

    if (results.length === 0) {
      return res.status(404).json({
        message: "Vendor tidak ditemukan"
      });
    }

    res.json({
      message: "Detail vendor berhasil diambil",
      data: results[0]
    });
  } catch (error) {
    console.error("Error in getVendorById:", error);
    res.status(500).json({
      message: "Gagal mengambil detail vendor",
      error: error.message
    });
  }
};

// ===============================
// CREATE VENDOR
// ===============================
exports.createVendor = async (req, res) => {
  try {
    const { name, address, phone } = req.body;

    const sql = `
      INSERT INTO vendors (name, address, phone)
      VALUES (?, ?, ?)
    `;

    const [result] = await db().query(sql, [name, address || null, phone || null]);

    res.status(201).json({
      message: "Vendor berhasil dibuat",
      data: {
        id: result.insertId,
        name,
        address: address || null,
        phone: phone || null,
        created_at: new Date()
      }
    });
  } catch (error) {
    console.error("Error in createVendor:", error);
    res.status(500).json({
      message: "Gagal membuat vendor",
      error: error.message
    });
  }
};

// ===============================
// UPDATE VENDOR
// ===============================
exports.updateVendor = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, phone } = req.body;

    // Cek apakah vendor ada
    const [vendorCheck] = await db().query(
      'SELECT id FROM vendors WHERE id = ?',
      [id]
    );

    if (vendorCheck.length === 0) {
      return res.status(404).json({
        message: "Vendor tidak ditemukan"
      });
    }

    const sql = `
      UPDATE vendors
      SET name = ?, address = ?, phone = ?
      WHERE id = ?
    `;

    const [result] = await db().query(sql, [name, address || null, phone || null, id]);

    res.json({
      message: "Vendor berhasil diubah"
    });
  } catch (error) {
    console.error("Error in updateVendor:", error);
    res.status(500).json({
      message: "Gagal mengubah vendor",
      error: error.message
    });
  }
};

// ===============================
// DELETE VENDOR
// ===============================
exports.deleteVendor = async (req, res) => {
  try {
    const { id } = req.params;

    // Cek apakah vendor ada
    const [vendorCheck] = await db().query(
      'SELECT id FROM vendors WHERE id = ?',
      [id]
    );

    if (vendorCheck.length === 0) {
      return res.status(404).json({
        message: "Vendor tidak ditemukan"
      });
    }

    // Cek apakah ada procurement request yang menggunakan vendor ini
    const [procCheck] = await db().query(
      'SELECT COUNT(*) as count FROM procurement_requests WHERE vendor_id = ?',
      [id]
    );

    if (procCheck[0].count > 0) {
      return res.status(400).json({
        message: `Vendor ini tidak bisa dihapus karena masih digunakan oleh ${procCheck[0].count} pengajuan`,
        errors: [`Ada relasi dengan procurement_requests yang masih aktif`]
      });
    }

    const sql = "DELETE FROM vendors WHERE id = ?";
    const [result] = await db().query(sql, [id]);

    res.json({
      message: "Vendor berhasil dihapus"
    });
  } catch (error) {
    console.error("Error in deleteVendor:", error);
    res.status(500).json({
      message: "Gagal menghapus vendor",
      error: error.message
    });
  }
};