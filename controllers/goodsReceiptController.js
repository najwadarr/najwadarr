const db = require("../config/db");

// GET ALL GOODS RECEIPTS
exports.getAllGoodsReceipts = (req, res) => {
  const sql = `
    SELECT
      goods_receipt.*,
      purchase_orders.po_number,
      products.name AS item_name,
      vendors.name AS vendor_name
    FROM goods_receipt
    JOIN purchase_orders ON goods_receipt.po_id = purchase_orders.id
    JOIN products ON goods_receipt.item_id = products.id
    LEFT JOIN vendors ON purchase_orders.vendor_id = vendors.id
    ORDER BY goods_receipt.id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get goods receipts",
        error: err.message
      });
    }

    res.json({
      message: "Goods receipts retrieved successfully",
      data: results
    });
  });
};

// GET GOODS RECEIPT BY ID
exports.getGoodsReceiptById = (req, res) => {
  const { id } = req.params;
  const sql = `
    SELECT
      goods_receipt.*,
      purchase_orders.po_number,
      products.name AS item_name,
      vendors.name AS vendor_name
    FROM goods_receipt
    JOIN purchase_orders ON goods_receipt.po_id = purchase_orders.id
    JOIN products ON goods_receipt.item_id = products.id
    LEFT JOIN vendors ON purchase_orders.vendor_id = vendors.id
    WHERE goods_receipt.id = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get goods receipt",
        error: err.message
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Goods receipt not found"
      });
    }

    res.json({
      message: "Goods receipt retrieved successfully",
      data: results[0]
    });
  });
};

// CREATE GOODS RECEIPT
exports.createGoodsReceipt = (req, res) => {
  const { po_id, item_id, quantity_received, date_received, status } = req.body;

  if (!po_id || !item_id || quantity_received === undefined) {
    return res.status(400).json({
      message: "po_id, item_id, and quantity_received are required"
    });
  }

  if (!Number.isInteger(quantity_received) || quantity_received <= 0) {
    return res.status(400).json({
      message: "Quantity received must be a positive integer"
    });
  }

  const getPurchaseOrderSql = `SELECT * FROM purchase_orders WHERE id = ?`;

  db.query(getPurchaseOrderSql, [po_id], (err, poResults) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get purchase order",
        error: err.message
      });
    }

    if (poResults.length === 0) {
      return res.status(404).json({
        message: "Purchase order not found"
      });
    }

    const purchaseOrder = poResults[0];

    const getProcurementSql = `
      SELECT * FROM procurement_requests
      WHERE id = ?
    `;

    db.query(getProcurementSql, [purchaseOrder.procurement_id], (err, prResults) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to get procurement request",
          error: err.message
        });
      }

      if (prResults.length === 0) {
        return res.status(404).json({
          message: "Procurement request not found"
        });
      }

      const procurement = prResults[0];

      if (procurement.status !== "purchased") {
        return res.status(400).json({
          message: "Goods receipt can only be recorded for procurement requests with status purchased"
        });
      }

      const sql = `
        INSERT INTO goods_receipt
        (po_id, item_id, quantity_received, date_received, status)
        VALUES (?, ?, ?, ?, ?)
      `;

      db.query(
        sql,
        [
          po_id,
          item_id,
          quantity_received,
          date_received || new Date(),
          status || "received"
        ],
        (err, result) => {
          if (err) {
            return res.status(500).json({
              message: "Failed to create goods receipt",
              error: err.message
            });
          }

          const updateProcurementSql = `
            UPDATE procurement_requests
            SET status = 'received'
            WHERE id = ?
          `;

          db.query(updateProcurementSql, [purchaseOrder.procurement_id], (err) => {
            if (err) {
              return res.status(500).json({
                message: "Failed to update procurement status",
                error: err.message
              });
            }

            res.status(201).json({
              message: "Goods receipt created successfully",
              receiptId: result.insertId
            });
          });
        }
      );
    });
  });
};
