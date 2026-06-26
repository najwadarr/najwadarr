const { db } = require("../config/db");

// GET ALL PRODUCTS
exports.getAllProducts = async (req, res) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const whereClauses = [];
    const params = [];
    const countParams = [];

    if (search) {
      whereClauses.push("(products.name LIKE ? OR vendors.name LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
      countParams.push(`%${search}%`, `%${search}%`);
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const baseSql = `
      FROM products
      LEFT JOIN vendors ON products.vendor_id = vendors.id
      ${whereStr}
    `;

    const [countResult] = await db().query(`SELECT COUNT(*) as total ${baseSql}`, countParams);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    params.push(limit, offset);

    const sql = `
      SELECT products.*, vendors.name AS vendor_name
      ${baseSql}
      ORDER BY products.id ASC
      LIMIT ? OFFSET ?
    `;

    const [results] = await db().query(sql, params);

    res.json({
      message: "Products retrieved successfully",
      data: results,
      pagination: {
        total,
        page,
        limit,
        total_pages: totalPages
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get products",
      error: error.message
    });
  }
};

// GET PRODUCT BY ID
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID produk tidak valid" });
    }

    const sql = `
      SELECT products.*, vendors.name AS vendor_name
      FROM products
      LEFT JOIN vendors ON products.vendor_id = vendors.id
      WHERE products.id = ?
    `;
    const [results] = await db().query(sql, [id]);
    if (results.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({
      message: "Product retrieved successfully",
      data: results[0]
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get product",
      error: error.message
    });
  }
};

// CREATE PRODUCT
exports.createProduct = async (req, res) => {
  try {
    const { name, vendor_id, unit_price, quantity } = req.body;

    if (!name || unit_price === undefined || quantity === undefined) {
      return res.status(400).json({ message: "Name, unit_price, and quantity are required" });
    }
    if (typeof name !== "string" || name.trim() === "") {
      return res.status(400).json({ message: "Name must be a non-empty string" });
    }
    if (typeof unit_price !== "number" || unit_price <= 0) {
      return res.status(400).json({ message: "Unit price must be a positive number" });
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: "Quantity must be a non-negative integer" });
    }

    if (vendor_id) {
      const [vendorCheck] = await db().query('SELECT id FROM vendors WHERE id = ?', [vendor_id]);
      if (vendorCheck.length === 0) {
        return res.status(400).json({ message: `vendor_id ${vendor_id} tidak ditemukan` });
      }
    }

    const sql = `
      INSERT INTO products (name, vendor_id, unit_price, quantity)
      VALUES (?, ?, ?, ?)
    `;
    const [result] = await db().query(sql, [name.trim(), vendor_id || null, unit_price, quantity]);
    res.status(201).json({
      message: "Product created successfully",
      productId: result.insertId
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create product",
      error: error.message
    });
  }
};

// UPDATE PRODUCT
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, vendor_id, unit_price, quantity } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID produk tidak valid" });
    }
    if (!name || unit_price === undefined || quantity === undefined) {
      return res.status(400).json({ message: "Name, unit_price, and quantity are required" });
    }
    if (typeof name !== "string" || name.trim() === "") {
      return res.status(400).json({ message: "Name must be a non-empty string" });
    }
    if (typeof unit_price !== "number" || unit_price <= 0) {
      return res.status(400).json({ message: "Unit price must be a positive number" });
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: "Quantity must be a non-negative integer" });
    }

    if (vendor_id) {
      const [vendorCheck] = await db().query('SELECT id FROM vendors WHERE id = ?', [vendor_id]);
      if (vendorCheck.length === 0) {
        return res.status(400).json({ message: `vendor_id ${vendor_id} tidak ditemukan` });
      }
    }

    const sql = `
      UPDATE products
      SET name = ?, vendor_id = ?, unit_price = ?, quantity = ?
      WHERE id = ?
    `;
    const [result] = await db().query(sql, [name.trim(), vendor_id || null, unit_price, quantity, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Product updated successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update product",
      error: error.message
    });
  }
};

// DELETE PRODUCT
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ message: "ID produk tidak valid" });
    }

    const [productCheck] = await db().query('SELECT id FROM products WHERE id = ?', [id]);
    if (productCheck.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    const [procCheck] = await db().query(
      'SELECT COUNT(*) as count FROM procurement_requests WHERE item_name = (SELECT name FROM products WHERE id = ?)',
      [id]
    );

    const sql = "DELETE FROM products WHERE id = ?";
    const [result] = await db().query(sql, [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete product",
      error: error.message
    });
  }
};