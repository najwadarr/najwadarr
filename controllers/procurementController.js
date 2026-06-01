const { db } = require("../config/db");

// ===============================
// GET ALL PROCUREMENT REQUESTS
// ===============================
exports.getAllProcurements = async (req, res) => {
  try {
    const rawStatus = req.query.status;
    const status = rawStatus ? String(rawStatus).toLowerCase().trim() : null;

    const allowedStatuses = [
      "pending_supervisor",
      "pending_finance",
      "pending_purchasing",
      "approved",
      "rejected",
      "purchased",
      "received"
    ];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Status tidak valid",
        allowed_statuses: allowedStatuses
      });
    }

    let sql = `
      SELECT 
        procurement_requests.id,
        procurement_requests.requester_id,
        users.name AS requester_name,
        procurement_requests.vendor_id,
        vendors.name AS vendor_name,
        procurement_requests.item_name,
        procurement_requests.item_description,
        procurement_requests.quantity,
        procurement_requests.unit_price,
        procurement_requests.total_price,
        procurement_requests.status,
        procurement_requests.created_at,
        procurement_requests.updated_at
      FROM procurement_requests
      JOIN users ON procurement_requests.requester_id = users.id
      LEFT JOIN vendors ON procurement_requests.vendor_id = vendors.id
    `;

    const params = [];
    const whereClauses = [];

    // Requester hanya bisa lihat miliknya sendiri
    if (req.user.role === "requester") {
      whereClauses.push("procurement_requests.requester_id = ?");
      params.push(req.user.id);
    }

    // Filter status dari query params
    // Contoh: /api/procurements?status=pending_supervisor
    if (status) {
      whereClauses.push("procurement_requests.status = ?");
      params.push(status);
    }

    if (whereClauses.length > 0) {
      sql += ` WHERE ${whereClauses.join(" AND ")}`;
    }

    sql += " ORDER BY procurement_requests.id ASC";

    const [results] = await db().query(sql, params);

    res.json({
      message: "Pengajuan procurement berhasil diambil",
      data: results,
      count: results.length
    });
  } catch (error) {
    console.error("Error in getAllProcurements:", error);
    res.status(500).json({
      message: "Gagal mengambil data pengajuan",
      error: error.message
    });
  }
};

// ===============================
// GET PROCUREMENT REQUEST BY ID
// ===============================
exports.getProcurementById = async (req, res) => {
  try {
    const { id } = req.params;

    let sql = `
      SELECT 
        procurement_requests.id,
        procurement_requests.requester_id,
        users.name AS requester_name,
        procurement_requests.vendor_id,
        vendors.name AS vendor_name,
        procurement_requests.item_name,
        procurement_requests.item_description,
        procurement_requests.quantity,
        procurement_requests.unit_price,
        procurement_requests.total_price,
        procurement_requests.status,
        procurement_requests.created_at,
        procurement_requests.updated_at
      FROM procurement_requests
      JOIN users ON procurement_requests.requester_id = users.id
      LEFT JOIN vendors ON procurement_requests.vendor_id = vendors.id
      WHERE procurement_requests.id = ?
    `;

    const params = [id];

    // Requester hanya bisa lihat miliknya sendiri
    if (req.user.role === "requester") {
      sql += " AND procurement_requests.requester_id = ?";
      params.push(req.user.id);
    }

    const [results] = await db().query(sql, params);

    if (results.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan"
      });
    }

    res.json({
      message: "Detail pengajuan berhasil diambil",
      data: results[0]
    });
  } catch (error) {
    console.error("Error in getProcurementById:", error);
    res.status(500).json({
      message: "Gagal mengambil detail pengajuan",
      error: error.message
    });
  }
};

// ===============================
// CREATE PROCUREMENT REQUEST
// ===============================
exports.createProcurement = async (req, res) => {
  try {
    const { vendor_id, item_name, item_description, quantity, unit_price } = req.body;

    // Jika vendor_id ada, validasi bahwa vendor tersebut ada di database
    if (vendor_id) {
      const [vendorCheck] = await db().query(
        'SELECT id FROM vendors WHERE id = ?',
        [vendor_id]
      );

      if (vendorCheck.length === 0) {
        return res.status(400).json({
          message: `vendor_id ${vendor_id} tidak ditemukan`,
          errors: [`vendor dengan id ${vendor_id} tidak ada di database`]
        });
      }
    }

    // Hitung total_price otomatis
    const total_price = quantity * unit_price;

    const sql = `
      INSERT INTO procurement_requests 
      (requester_id, vendor_id, item_name, item_description, quantity, unit_price, total_price, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await db().query(sql, [
      req.user.id,
      vendor_id || null,
      item_name,
      item_description || null,
      quantity,
      unit_price,
      total_price,
      "pending_supervisor"
    ]);

    res.status(201).json({
      message: "Pengajuan procurement berhasil dibuat",
      data: {
        id: result.insertId,
        requester_id: req.user.id,
        vendor_id: vendor_id || null,
        item_name,
        item_description: item_description || null,
        quantity,
        unit_price,
        total_price,
        status: "pending_supervisor",
        created_at: new Date()
      }
    });
  } catch (error) {
    console.error("Error in createProcurement:", error);
    res.status(500).json({
      message: "Gagal membuat pengajuan procurement",
      error: error.message
    });
  }
};

// ===============================
// UPDATE PROCUREMENT REQUEST
// ===============================
exports.updateProcurement = async (req, res) => {
  try {
    const { id } = req.params;
    const { vendor_id, item_name, item_description, quantity, unit_price } = req.body;

    // Cek apakah request ini milik requester saat ini
    const [requestCheck] = await db().query(
      'SELECT id, status FROM procurement_requests WHERE id = ? AND requester_id = ?',
      [id, req.user.id]
    );

    if (requestCheck.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan atau bukan milik Anda"
      });
    }

    // Cek status - hanya bisa edit jika masih pending_supervisor
    if (requestCheck[0].status !== "pending_supervisor") {
      return res.status(400).json({
        message: `Pengajuan dengan status '${requestCheck[0].status}' tidak bisa diubah`
      });
    }

    // Jika vendor_id diubah, validasi bahwa vendor baru ada
    if (vendor_id) {
      const [vendorCheck] = await db().query(
        'SELECT id FROM vendors WHERE id = ?',
        [vendor_id]
      );

      if (vendorCheck.length === 0) {
        return res.status(400).json({
          message: `vendor_id ${vendor_id} tidak ditemukan`,
          errors: [`vendor dengan id ${vendor_id} tidak ada di database`]
        });
      }
    }

    // Hitung total_price jika quantity atau unit_price berubah
    let total_price = null;
    if (quantity && unit_price) {
      total_price = quantity * unit_price;
    }

    const updateFields = [];
    const updateParams = [];

    if (vendor_id !== undefined) {
      updateFields.push("vendor_id = ?");
      updateParams.push(vendor_id || null);
    }

    if (item_name !== undefined) {
      updateFields.push("item_name = ?");
      updateParams.push(item_name);
    }

    if (item_description !== undefined) {
      updateFields.push("item_description = ?");
      updateParams.push(item_description || null);
    }

    if (quantity !== undefined) {
      updateFields.push("quantity = ?");
      updateParams.push(quantity);
    }

    if (unit_price !== undefined) {
      updateFields.push("unit_price = ?");
      updateParams.push(unit_price);
    }

    if (total_price !== null) {
      updateFields.push("total_price = ?");
      updateParams.push(total_price);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        message: "Tidak ada data yang diubah"
      });
    }

    updateFields.push("updated_at = NOW()");
    updateParams.push(id);
    updateParams.push(req.user.id);

    const sql = `
      UPDATE procurement_requests
      SET ${updateFields.join(', ')}
      WHERE id = ? AND requester_id = ?
    `;

    const [result] = await db().query(sql, updateParams);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan"
      });
    }

    res.json({
      message: "Pengajuan procurement berhasil diubah"
    });
  } catch (error) {
    console.error("Error in updateProcurement:", error);
    res.status(500).json({
      message: "Gagal mengubah pengajuan procurement",
      error: error.message
    });
  }
};

// ===============================
// DELETE PROCUREMENT REQUEST
// ===============================
exports.deleteProcurement = async (req, res) => {
  try {
    const { id } = req.params;

    // Cek apakah request ini milik requester saat ini
    const [requestCheck] = await db().query(
      'SELECT id, status FROM procurement_requests WHERE id = ? AND requester_id = ?',
      [id, req.user.id]
    );

    if (requestCheck.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan atau bukan milik Anda"
      });
    }

    // Cek status - hanya bisa delete jika masih pending_supervisor
    if (requestCheck[0].status !== "pending_supervisor") {
      return res.status(400).json({
        message: `Pengajuan dengan status '${requestCheck[0].status}' tidak bisa dihapus`
      });
    }

    const sql = `
      DELETE FROM procurement_requests
      WHERE id = ? AND requester_id = ?
    `;

    const [result] = await db().query(sql, [id, req.user.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan"
      });
    }

    res.json({
      message: "Pengajuan procurement berhasil dihapus"
    });
  } catch (error) {
    console.error("Error in deleteProcurement:", error);
    res.status(500).json({
      message: "Gagal menghapus pengajuan procurement",
      error: error.message
    });
  }
};