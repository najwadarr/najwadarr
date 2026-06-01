const { db } = require("../config/db");

// ===============================
// GET PROCUREMENT REPORT
// ===============================
exports.getProcurementReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let sql = `
      SELECT
        COUNT(*) AS totalRequests,

        COALESCE(SUM(total_price), 0) AS totalValue,

        SUM(CASE WHEN status = 'pending_supervisor' THEN 1 ELSE 0 END) AS pendingSupervisor,
        SUM(CASE WHEN status = 'pending_finance' THEN 1 ELSE 0 END) AS pendingFinance,
        SUM(CASE WHEN status = 'pending_purchasing' THEN 1 ELSE 0 END) AS pendingPurchasing,

        SUM(CASE 
          WHEN status IN ('pending_supervisor', 'pending_finance', 'pending_purchasing') 
          THEN 1 ELSE 0 
        END) AS pending,

        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
        SUM(CASE WHEN status = 'purchased' THEN 1 ELSE 0 END) AS purchased,
        SUM(CASE WHEN status = 'received' THEN 1 ELSE 0 END) AS received

      FROM procurement_requests
    `;

    const params = [];
    const whereClauses = [];

    if (startDate) {
      const start = new Date(startDate);

      if (isNaN(start.getTime())) {
        return res.status(400).json({
          message: "Invalid date format for startDate. Gunakan format YYYY-MM-DD"
        });
      }

      whereClauses.push("DATE(created_at) >= ?");
      params.push(startDate);
    }

    if (endDate) {
      const end = new Date(endDate);

      if (isNaN(end.getTime())) {
        return res.status(400).json({
          message: "Invalid date format for endDate. Gunakan format YYYY-MM-DD"
        });
      }

      whereClauses.push("DATE(created_at) <= ?");
      params.push(endDate);
    }

    if (whereClauses.length > 0) {
      sql += ` WHERE ${whereClauses.join(" AND ")}`;
    }

    const [results] = await db().query(sql, params);

    const report = results[0];

    res.json({
      message: "Procurement report retrieved successfully",
      data: {
        totalRequests: Number(report.totalRequests || 0),

        pending: Number(report.pending || 0),
        pendingSupervisor: Number(report.pendingSupervisor || 0),
        pendingFinance: Number(report.pendingFinance || 0),
        pendingPurchasing: Number(report.pendingPurchasing || 0),

        approved: Number(report.approved || 0),
        rejected: Number(report.rejected || 0),
        purchased: Number(report.purchased || 0),
        received: Number(report.received || 0),

        totalValue: Number(report.totalValue || 0),

        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    console.error("Error in getProcurementReport:", error);

    res.status(500).json({
      message: "Failed to get procurement report",
      error: error.message
    });
  }
};