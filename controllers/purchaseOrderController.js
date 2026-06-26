const { db } = require("../config/db"); // AMBIL KONEKSI DATABASE DENGAN DESTRUCTURING

// GET ALL PURCHASE ORDERS
exports.getAllPurchaseOrders = async (req, res) => { // TAMBAH ASYNC
  // query ambil PO + data procurement & vendor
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

  try {
    const [results] = await db().query(sql); // MENGGUNAKAN db().query DAN AWAIT
    res.json({ // balikin data PO
      message: "Purchase orders retrieved successfully",
      data: results
    });
  } catch (err) { // kalau error
    return res.status(500).json({ // balikin error
      message: "Failed to get purchase orders",
      error: err.message
    });
  }
};

// GET PURCHASE ORDER BY ID
exports.getPurchaseOrderById = async (req, res) => { // TAMBAH ASYNC
  const { id } = req.params; // ambil id dari url

  // query gabung PO + procurement + vendor filter by id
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

  try {
    const [results] = await db().query(sql, [id]); // MENGGUNAKAN db().query DAN AWAIT
    if (results.length === 0) { // kalau PO nggak ada
      return res.status(404).json({
        message: "Purchase order not found"
      });
    }

    res.json({ // balikin detail PO
      message: "Purchase order retrieved successfully",
      data: results[0]
    });
  } catch (err) { // kalau error
    return res.status(500).json({
      message: "Failed to get purchase order",
      error: err.message
    });
  }
};

// CREATE PURCHASE ORDER
exports.createPurchaseOrder = async (req, res) => { // TAMBAH ASYNC
  const { procurement_id, vendor_id, date } = req.body; // ambil data dari body

  if (!procurement_id) { // cek procurement_id wajib
    return res.status(400).json({
      message: "procurement_id is required"
    });
  }

  try {
    // query ambil procurement request
    const getProcurementSql = `SELECT * FROM procurement_requests WHERE id = ?`;
    const [results] = await db().query(getProcurementSql, [procurement_id]); // MENGGUNAKAN db().query DAN AWAIT

    if (results.length === 0) { // kalau procurement nggak ada
      return res.status(404).json({
        message: "Procurement request not found"
      });
    }

    const procurement = results[0]; // ambil procurement pertama

    if (procurement.status !== "approved") { // cuma bisa buat PO kalau procurement approved
      return res.status(400).json({
        message: "Purchase order can only be generated for approved procurement requests"
      });
    }

    const referenceVendorId = procurement.vendor_id || vendor_id; // pilih vendor dari procurement atau input
    if (!referenceVendorId) { // kalau nggak ada vendor
      return res.status(400).json({
        message: "vendor_id is required when procurement request does not specify a vendor"
      });
    }

    const poNumber = `PO-${Date.now()}-${Math.floor(Math.random() * 1000)}`; // generate nomor PO unik

    // query insert PO baru
    const sql = `
      INSERT INTO purchase_orders
      (procurement_id, vendor_id, po_number, date, status)
      VALUES (?, ?, ?, ?, ?)
    `;

    // JALANKAN INSERT MENGGUNAKAN db().query DAN AWAIT
    const [result] = await db().query(sql, [
      procurement_id, 
      referenceVendorId, 
      poNumber, 
      date || new Date(), 
      "created"
    ]);

    // query update status procurement jadi purchased
    const updateProcurementSql = `
      UPDATE procurement_requests
      SET status = 'purchased'
      WHERE id = ?
    `;

    await db().query(updateProcurementSql, [procurement_id]); // JALANKAN UPDATE MENGGUNAKAN db().query DAN AWAIT

    res.status(201).json({ // balikin respon sukses
      message: "Purchase order created successfully",
      purchaseOrderId: result.insertId,
      poNumber
    });

  } catch (err) { // jika terjadi error di salah satu proses async di atas
    return res.status(500).json({
      message: err.message.includes("procurement status") 
        ? "Failed to update procurement status" 
        : "Failed to create purchase order",
      error: err.message
    });
  }
};