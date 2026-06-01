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
    const sql = `
      SELECT 
        approval_steps.id,
        approval_steps.request_id,
        approval_steps.step_order,
        roles.name AS approver_role,
        users.name AS approver_name,
        approval_steps.status,
        approval_steps.note,
        approval_steps.approved_at,
        approval_steps.created_at,
        approval_steps.updated_at
      FROM approval_steps
      JOIN roles ON approval_steps.approver_role_id = roles.id
      LEFT JOIN users ON approval_steps.approver_user_id = users.id
      ORDER BY approval_steps.id ASC
    `;

    const [results] = await db().query(sql);

    res.json({
      message: "Riwayat approval berhasil diambil",
      data: results,
      count: results.length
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

    // Validasi role
    if (!approvalFlow[userRole]) {
      return res.status(403).json({
        message: "Access denied. Role ini tidak termasuk alur approval."
      });
    }

    const roleConfig = approvalFlow[userRole];

    // Cek request ada dan statusnya sesuai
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

    // Update status procurement request
    await db().query(
      `UPDATE procurement_requests SET status = ? WHERE id = ?`,
      [roleConfig.nextStatus, requestId]
    );

    // Cek role di database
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

    // Insert approval step
    await db().query(
      `INSERT INTO approval_steps (request_id, step_order, approver_role_id, approver_user_id, status, note, approved_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [
        requestId,
        roleConfig.stepOrder,
        roleId,
        req.user.id,
        "approved",
        note || null
      ]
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

    // Validasi role
    if (!approvalFlow[userRole]) {
      return res.status(403).json({
        message: "Access denied. Role ini tidak termasuk alur approval."
      });
    }

    const roleConfig = approvalFlow[userRole];

    // Cek request ada dan statusnya sesuai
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

    // Update status menjadi rejected
    await db().query(
      `UPDATE procurement_requests SET status = ? WHERE id = ?`,
      ["rejected", requestId]
    );

    // Cek role di database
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

    // Insert rejection step
    await db().query(
      `INSERT INTO approval_steps (request_id, step_order, approver_role_id, approver_user_id, status, note, approved_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [
        requestId,
        roleConfig.stepOrder,
        roleId,
        req.user.id,
        "rejected",
        note
      ]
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
