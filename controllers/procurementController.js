const { db } = require("../config/db");

// ===============================
// GET ALL PROCUREMENT REQUESTS
// ===============================
exports.getAllProcurements = async (req, res) => {
  try {
    const rawStatus = req.query.status;
    const status = rawStatus ? String(rawStatus).toLowerCase().trim() : null;
    const search = req.query.search ? String(req.query.search).trim() : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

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

    const params = [];
    const countParams = [];
    const whereClauses = [];

    if (req.user.role === "requester") {
      whereClauses.push("procurement_requests.requester_id = ?");
      params.push(req.user.id);
      countParams.push(req.user.id);
    }

    if (status) {
      whereClauses.push("procurement_requests.status = ?");
      params.push(status);
      countParams.push(status);
    }

    if (search) {
      whereClauses.push("(procurement_requests.item_name LIKE ? OR users.name LIKE ? OR vendors.name LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const baseSql = `
      FROM procurement_requests
      JOIN users ON procurement_requests.requester_id = users.id
      LEFT JOIN vendors ON procurement_requests.vendor_id = vendors.id
      ${whereStr}
    `;

    const [countResult] = await db().query(`SELECT COUNT(*) as total ${baseSql}`, countParams);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    params.push(limit, offset);

    const sql = `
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
      ${baseSql}
      ORDER BY procurement_requests.id ASC
      LIMIT ? OFFSET ?
    `;

    const [results] = await db().query(sql, params);

    res.json({
      message: "Pengajuan procurement berhasil diambil",
      data: results,
      pagination: {
        total,
        page,
        limit,
        total_pages: totalPages
      }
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

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID pengajuan tidak valid" });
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
      WHERE procurement_requests.id = ?
    `;

    const params = [id];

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
    const { product_id, vendor_id, item_name, item_description, quantity, unit_price } = req.body;

    if (!product_id) {
      if (!item_name || String(item_name).trim() === "") {
        return res.status(400).json({ message: "item_name wajib diisi jika tidak menggunakan product_id" });
      }
      if (!quantity || isNaN(quantity) || quantity <= 0) {
        return res.status(400).json({ message: "quantity harus berupa angka positif" });
      }
      if (!unit_price || isNaN(unit_price) || unit_price <= 0) {
        return res.status(400).json({ message: "unit_price harus berupa angka positif" });
      }
    }

    let finalVendorId = vendor_id || null;
    let finalItemName = item_name;
    let finalUnitPrice = unit_price;

    if (product_id) {
      const [productCheck] = await db().query(
        'SELECT id, name, vendor_id, unit_price FROM products WHERE id = ?',
        [product_id]
      );

      if (productCheck.length === 0) {
        return res.status(400).json({
          message: `product_id ${product_id} tidak ditemukan`,
          errors: [`produk dengan id ${product_id} tidak ada di database`]
        });
      }

      finalItemName = productCheck[0].name;
      finalVendorId = productCheck[0].vendor_id;
      finalUnitPrice = productCheck[0].unit_price;
    } else {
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
    }

    const total_price = quantity * finalUnitPrice;

    const sql = `
      INSERT INTO procurement_requests 
      (requester_id, vendor_id, item_name, item_description, quantity, unit_price, total_price, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await db().query(sql, [
      req.user.id,
      finalVendorId,
      finalItemName,
      item_description || null,
      quantity,
      finalUnitPrice,
      total_price,
      "pending_supervisor"
    ]);

    res.status(201).json({
      message: "Pengajuan procurement berhasil dibuat",
      data: {
        id: result.insertId,
        requester_id: req.user.id,
        product_id: product_id || null,
        vendor_id: finalVendorId,
        item_name: finalItemName,
        item_description: item_description || null,
        quantity,
        unit_price: finalUnitPrice,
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

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID pengajuan tidak valid" });
    }

    if (item_name !== undefined && String(item_name).trim() === "") {
      return res.status(400).json({ message: "item_name tidak boleh kosong" });
    }
    if (quantity !== undefined && (isNaN(quantity) || quantity <= 0)) {
      return res.status(400).json({ message: "quantity harus berupa angka positif" });
    }
    if (unit_price !== undefined && (isNaN(unit_price) || unit_price <= 0)) {
      return res.status(400).json({ message: "unit_price harus berupa angka positif" });
    }

    const [requestCheck] = await db().query(
      'SELECT id, status FROM procurement_requests WHERE id = ? AND requester_id = ?',
      [id, req.user.id]
    );

    if (requestCheck.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan atau bukan milik Anda"
      });
    }

    if (requestCheck[0].status !== "pending_supervisor") {
      return res.status(400).json({
        message: `Pengajuan dengan status '${requestCheck[0].status}' tidak bisa diubah`
      });
    }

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

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID pengajuan tidak valid" });
    }

    const [requestCheck] = await db().query(
      'SELECT id, status FROM procurement_requests WHERE id = ? AND requester_id = ?',
      [id, req.user.id]
    );

    if (requestCheck.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan atau bukan milik Anda"
      });
    }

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

// ===============================
// GET PROCUREMENT TRACKING BY ID
// ===============================
exports.getTrackingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID pengajuan tidak valid" });
    }

    let sqlRequest = `
      SELECT 
        procurement_requests.id,
        procurement_requests.item_name,
        procurement_requests.item_description,
        procurement_requests.quantity,
        procurement_requests.unit_price,
        procurement_requests.total_price,
        procurement_requests.status,
        procurement_requests.requester_id,
        users.name AS requester_name,
        vendors.name AS vendor_name,
        procurement_requests.created_at
      FROM procurement_requests
      JOIN users ON procurement_requests.requester_id = users.id
      LEFT JOIN vendors ON procurement_requests.vendor_id = vendors.id
      WHERE procurement_requests.id = ?
    `;

    const params = [id];

    if (req.user.role === "requester") {
      sqlRequest += " AND procurement_requests.requester_id = ?";
      params.push(req.user.id);
    }

    const [requestData] = await db().query(sqlRequest, params);

    if (requestData.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan"
      });
    }

    const procurement = requestData[0];

    const [approvalSteps] = await db().query(
      `SELECT 
        approval_steps.step_order,
        approval_steps.approver_role_id,
        roles.name AS role,
        approval_steps.status,
        approval_steps.note AS notes,
        users.name AS approver_name,
        approval_steps.created_at,
        approval_steps.updated_at
      FROM approval_steps
      LEFT JOIN users ON approval_steps.approver_user_id = users.id
      LEFT JOIN roles ON approval_steps.approver_role_id = roles.id
      WHERE approval_steps.request_id = ?
      ORDER BY approval_steps.step_order ASC`,
      [id]
    );

    const currentStep = approvalSteps.find(s => s.status === "pending") || null;

    const statusLabel = {
      pending_supervisor: "Menunggu persetujuan Supervisor",
      pending_finance:    "Menunggu persetujuan Finance",
      pending_purchasing: "Menunggu persetujuan Purchasing",
      approved:           "Disetujui semua pihak",
      rejected:           "Ditolak",
      purchased:          "Sudah dibuat Purchase Order",
      received:           "Barang sudah diterima"
    };

    res.json({
      message: "Tracking pengajuan berhasil diambil",
      data: {
        request_id:       procurement.id,
        item_name:        procurement.item_name,
        item_description: procurement.item_description,
        quantity:         procurement.quantity,
        unit_price:       procurement.unit_price,
        total_price:      procurement.total_price,
        vendor_name:      procurement.vendor_name,
        requester_name:   procurement.requester_name,
        submitted_at:     procurement.created_at,
        current_status:   procurement.status,
        status_label:     statusLabel[procurement.status] || procurement.status,
        current_step:     currentStep
          ? { step_order: currentStep.step_order, role: currentStep.role }
          : null,
        total_steps:      approvalSteps.length,
        approval_history: approvalSteps.map(step => ({
          step:        step.step_order,
          role:        step.role,
          status:      step.status,
          approver:    step.approver_name || null,
          notes:       step.notes || null,
          approved_at: step.status !== "pending" ? step.updated_at : null
        }))
      }
    });
  } catch (error) {
    console.error("Error in getTrackingById:", error);
    res.status(500).json({
      message: "Gagal mengambil tracking pengajuan",
      error: error.message
    });
  }
};