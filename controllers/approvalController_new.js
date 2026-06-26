const { db } = require("../config/db");

const approvalFlow = {
  supervisor: {
    currentStatus: "pending_supervisor",
    nextStatus: "pending_finance",
    stepOrder: 1
  },
  finance: {
    currentStatus: "pending_finance",
    nextStatus: "pending_purchasing",
    stepOrder: 2
  },
  purchasing: {
    currentStatus: "pending_purchasing",
    nextStatus: "approved",
    stepOrder: 3
  }
};

// ===============================
// GET ALL APPROVAL HISTORY
// ===============================
exports.getAllApprovals = async (req, res) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : null;
    const statusFilter = req.query.status ? String(req.query.status).toLowerCase().trim() : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const allowedStatuses = ["approved", "rejected", "pending"];

    if (statusFilter && !allowedStatuses.includes(statusFilter)) {
      return res.status(400).json({
        message: "Status tidak valid",
        allowed_statuses: allowedStatuses
      });
    }

    const whereClauses = [];
    const params = [];
    const countParams = [];

    if (statusFilter) {
      whereClauses.push("approval_steps.status = ?");
      params.push(statusFilter);
      countParams.push(statusFilter);
    }

    if (search) {
      whereClauses.push("(procurement_requests.item_name LIKE ? OR users.name LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
      countParams.push(`%${search}%`, `%${search}%`);
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const baseSql = `
      FROM approval_steps
      JOIN procurement_requests ON approval_steps.request_id = procurement_requests.id
      JOIN roles ON approval_steps.approver_role_id = roles.id
      JOIN users ON approval_steps.approver_user_id = users.id
      ${whereStr}
    `;

    const [countResult] = await db().query(`SELECT COUNT(*) as total ${baseSql}`, countParams);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    params.push(limit, offset);

    const sql = `
      SELECT
        approval_steps.id,
        approval_steps.request_id,
        procurement_requests.item_name,
        approval_steps.step_order,
        approval_steps.approver_role_id,
        roles.name AS approver_role,
        approval_steps.approver_user_id,
        users.name AS approver_name,
        approval_steps.status,
        approval_steps.note,
        approval_steps.approved_at,
        approval_steps.created_at
      ${baseSql}
      ORDER BY approval_steps.id ASC
      LIMIT ? OFFSET ?
    `;

    const [results] = await db().query(sql, params);

    res.json({
      message: "Riwayat approval berhasil diambil",
      data: results,
      pagination: {
        total,
        page,
        limit,
        total_pages: totalPages
      }
    });
  } catch (error) {
    console.error("Error in getAllApprovals:", error);
    res.status(500).json({
      message: "Gagal mengambil riwayat approval",
      error: error.message
    });
  }
};

// ===============================
// APPROVE PROCUREMENT REQUEST
// ===============================
exports.approveRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { note } = req.body;
    const userRole = req.user.role;

    if (!requestId || isNaN(requestId)) {
      return res.status(400).json({ message: "ID pengajuan tidak valid" });
    }

    if (!approvalFlow[userRole]) {
      return res.status(403).json({
        message: "Access denied. Role ini tidak termasuk alur approval."
      });
    }

    const roleConfig = approvalFlow[userRole];

    const [requestCheck] = await db().query(
      `SELECT id, status FROM procurement_requests WHERE id = ?`,
      [requestId]
    );

    if (requestCheck.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan"
      });
    }

    const request = requestCheck[0];
    if (request.status !== roleConfig.currentStatus) {
      return res.status(400).json({
        message: `Pengajuan belum berada di tahap '${roleConfig.currentStatus}'`
      });
    }

    await db().query(
      `UPDATE procurement_requests SET status = ? WHERE id = ?`,
      [roleConfig.nextStatus, requestId]
    );

    const [roleCheck] = await db().query(
      `SELECT id FROM roles WHERE name = ?`,
      [userRole]
    );

    if (roleCheck.length === 0) {
      return res.status(404).json({
        message: "Role tidak ditemukan"
      });
    }

    const roleId = roleCheck[0].id;

    await db().query(
      `INSERT INTO approval_steps (request_id, step_order, approver_role_id, approver_user_id, status, note, approved_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [requestId, roleConfig.stepOrder, roleId, req.user.id, "approved", note || null]
    );

    res.json({
      message: "Pengajuan procurement berhasil disetujui",
      data: {
        requestId,
        previousStatus: roleConfig.currentStatus,
        nextStatus: roleConfig.nextStatus,
        approvedBy: req.user.id,
        approvedByRole: userRole,
        approvedAt: new Date()
      }
    });
  } catch (error) {
    console.error("Error in approveRequest:", error);
    res.status(500).json({
      message: "Gagal menyetujui pengajuan procurement",
      error: error.message
    });
  }
};

// ===============================
// REJECT PROCUREMENT REQUEST
// ===============================
exports.rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { note } = req.body;
    const userRole = req.user.role;

    if (!requestId || isNaN(requestId)) {
      return res.status(400).json({ message: "ID pengajuan tidak valid" });
    }

    if (!approvalFlow[userRole]) {
      return res.status(403).json({
        message: "Access denied. Role ini tidak termasuk alur approval."
      });
    }

    if (!note || String(note).trim() === "") {
      return res.status(400).json({ message: "Alasan penolakan (note) wajib diisi" });
    }

    const roleConfig = approvalFlow[userRole];

    const [requestCheck] = await db().query(
      `SELECT id, status FROM procurement_requests WHERE id = ?`,
      [requestId]
    );

    if (requestCheck.length === 0) {
      return res.status(404).json({
        message: "Pengajuan procurement tidak ditemukan"
      });
    }

    const request = requestCheck[0];
    if (request.status !== roleConfig.currentStatus) {
      return res.status(400).json({
        message: `Pengajuan belum berada di tahap '${roleConfig.currentStatus}'`
      });
    }

    await db().query(
      `UPDATE procurement_requests SET status = ? WHERE id = ?`,
      ["rejected", requestId]
    );

    const [roleCheck] = await db().query(
      `SELECT id FROM roles WHERE name = ?`,
      [userRole]
    );

    if (roleCheck.length === 0) {
      return res.status(404).json({
        message: "Role tidak ditemukan"
      });
    }

    const roleId = roleCheck[0].id;

    await db().query(
      `INSERT INTO approval_steps (request_id, step_order, approver_role_id, approver_user_id, status, note, approved_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [requestId, roleConfig.stepOrder, roleId, req.user.id, "rejected", note]
    );

    res.json({
      message: "Pengajuan procurement berhasil ditolak",
      data: {
        requestId,
        status: "rejected",
        rejectedBy: req.user.id,
        rejectedByRole: userRole,
        rejectedAt: new Date(),
        reason: note
      }
    });
  } catch (error) {
    console.error("Error in rejectRequest:", error);
    res.status(500).json({
      message: "Gagal menolak pengajuan procurement",
      error: error.message
    });
  }
};