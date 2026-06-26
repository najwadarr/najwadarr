const { db } = require("../config/db");

// ===============================
// GET ALL GOODS RECEIPTS
// ===============================
exports.getAllGoodsReceipts = async (req, res) => {
  try {
    const [results] = await db().query(`
      SELECT
        goods_receipt.*,
        purchase_orders.po_number
      FROM goods_receipt
      JOIN purchase_orders ON goods_receipt.po_id = purchase_orders.id
      ORDER BY goods_receipt.id ASC
    `);

    return res.json({
      message: "Goods receipts retrieved successfully",
      data: results
    });
  } catch (err) {
    return res.status(500).json({
      message: "Failed to get goods receipts",
      error: err.message
    });
  }
};

// ===============================
// GET GOODS RECEIPT BY ID
// ===============================
exports.getGoodsReceiptById = async (req, res) => {
  const { id } = req.params;

  try {
    const [results] = await db().query(`
      SELECT
        goods_receipt.*,
        purchase_orders.po_number
      FROM goods_receipt
      JOIN purchase_orders ON goods_receipt.po_id = purchase_orders.id
      WHERE goods_receipt.id = ?
    `, [id]);

    if (results.length === 0) {
      return res.status(404).json({ message: "Goods receipt not found" });
    }

    return res.json({
      message: "Goods receipt retrieved successfully",
      data: results[0]
    });
  } catch (err) {
    return res.status(500).json({
      message: "Failed to get goods receipt",
      error: err.message
    });
  }
};

// ===============================
// CREATE GOODS RECEIPT
// ===============================
exports.createGoodsReceipt = async (req, res) => {
  const { po_id, item_id, quantity_received, date_received, status } = req.body;

  // 1. Validasi Input Dasar
  if (!po_id || quantity_received === undefined) {
    return res.status(400).json({ message: "po_id and quantity_received are required" });
  }

  if (!Number.isInteger(quantity_received) || quantity_received <= 0) {
    return res.status(400).json({ message: "Quantity received must be a positive integer" });
  }

  try {
    // 2. Cek Purchase Order
    const [poResults] = await db().query(
      `SELECT * FROM purchase_orders WHERE id = ?`, [po_id]
    );
    if (poResults.length === 0) {
      return res.status(404).json({ message: `Purchase order with ID ${po_id} not found` });
    }

    const purchaseOrder = poResults[0];

    // 3. Cek Procurement Request
    const [prResults] = await db().query(
      `SELECT * FROM procurement_requests WHERE id = ?`, [purchaseOrder.procurement_id]
    );
    if (prResults.length === 0) {
      return res.status(404).json({ message: `Procurement request not found` });
    }

    const procurement = prResults[0];

    // 4. Validasi Status Harus 'purchased'
    if (procurement.status !== "purchased") {
      return res.status(400).json({
        message: `Goods receipt can only be recorded for status 'purchased'. Current status is '${procurement.status}'`
      });
    }

    // 5. Insert Goods Receipt
    const finalItemId = item_id || purchaseOrder.procurement_id;
    const finalDate = date_received || new Date().toISOString().slice(0, 10);
    const finalStatus = status || "received";

    const [result] = await db().query(
      `INSERT INTO goods_receipt (po_id, item_id, quantity_received, date_received, status) VALUES (?, ?, ?, ?, ?)`,
      [po_id, finalItemId, quantity_received, finalDate, finalStatus]
    );

    // 6. Update Status Procurement Jadi 'received'
    await db().query(
      `UPDATE procurement_requests SET status = 'received' WHERE id = ?`,
      [purchaseOrder.procurement_id]
    );

    return res.status(201).json({
      message: "Goods receipt created successfully",
      receiptId: result.insertId
    });

  } catch (err) {
    return res.status(500).json({
      message: "Internal server error",
      error: err.message
    });
  }
};