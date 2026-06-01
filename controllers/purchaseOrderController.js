const db = require("../config/db");

// GET ALL PURCHASE ORDERS
exports.getAllPurchaseOrders = (req, res) => {
  const sql = `
    SELECT
      purchase_orders.*,
      procurement_requests.item_name,
      procurement_requests.quantity AS procurement_quantity,
      procurement_requests.unit_price,
      vendors.name AS vendor_name
    FROM purchase_orders
    JOIN procurement_requests ON purchase_orders.procurement_id = procurement_requests.id
    LEFT JOIN vendors ON purchase_orders.vendor_id = vendors.id
    ORDER BY purchase_orders.id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get purchase orders",
        error: err.message
      });
    }

    res.json({
      message: "Purchase orders retrieved successfully",
      data: results
    });
  });
};

// GET PURCHASE ORDER BY ID
exports.getPurchaseOrderById = (req, res) => {
  const { id } = req.params;
  const sql = `
    SELECT
      purchase_orders.*,
      procurement_requests.item_name,
      procurement_requests.quantity AS procurement_quantity,
      procurement_requests.unit_price,
      vendors.name AS vendor_name
    FROM purchase_orders
    JOIN procurement_requests ON purchase_orders.procurement_id = procurement_requests.id
    LEFT JOIN vendors ON purchase_orders.vendor_id = vendors.id
    WHERE purchase_orders.id = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get purchase order",
        error: err.message
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Purchase order not found"
      });
    }

    res.json({
      message: "Purchase order retrieved successfully",
      data: results[0]
    });
  });
};

// CREATE PURCHASE ORDER
exports.createPurchaseOrder = (req, res) => {
  const { procurement_id, vendor_id, date } = req.body;

  if (!procurement_id) {
    return res.status(400).json({
      message: "procurement_id is required"
    });
  }

  const getProcurementSql = `SELECT * FROM procurement_requests WHERE id = ?`;

  db.query(getProcurementSql, [procurement_id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get procurement request",
        error: err.message
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Procurement request not found"
      });
    }

    const procurement = results[0];

    if (procurement.status !== "approved") {
      return res.status(400).json({
        message: "Purchase order can only be generated for approved procurement requests"
      });
    }

    const referenceVendorId = procurement.vendor_id || vendor_id;
    if (!referenceVendorId) {
      return res.status(400).json({
        message: "vendor_id is required when procurement request does not specify a vendor"
      });
    }

    const poNumber = `PO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const sql = `
      INSERT INTO purchase_orders
      (procurement_id, vendor_id, po_number, date, status)
      VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
      sql,
      [procurement_id, referenceVendorId, poNumber, date || new Date(), "created"],
      (err, result) => {
        if (err) {
          return res.status(500).json({
            message: "Failed to create purchase order",
            error: err.message
          });
        }

        const updateProcurementSql = `
          UPDATE procurement_requests
          SET status = 'purchased'
          WHERE id = ?
        `;

        db.query(updateProcurementSql, [procurement_id], (err) => {
          if (err) {
            return res.status(500).json({
              message: "Failed to update procurement status",
              error: err.message
            });
          }

          res.status(201).json({
            message: "Purchase order created successfully",
            purchaseOrderId: result.insertId,
            poNumber
          });
        });
      }
    );
  });
};
