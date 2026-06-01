const db = require("../config/db");

// GET ALL PRODUCTS
exports.getAllProducts = (req, res) => {
  const sql = `
    SELECT products.*, vendors.name AS vendor_name
    FROM products
    LEFT JOIN vendors ON products.vendor_id = vendors.id
    ORDER BY products.id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get products",
        error: err.message
      });
    }

    res.json({
      message: "Products retrieved successfully",
      data: results
    });
  });
};

// GET PRODUCT BY ID
exports.getProductById = (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT products.*, vendors.name AS vendor_name
    FROM products
    LEFT JOIN vendors ON products.vendor_id = vendors.id
    WHERE products.id = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to get product",
        error: err.message
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json({
      message: "Product retrieved successfully",
      data: results[0]
    });
  });
};

// CREATE PRODUCT
exports.createProduct = (req, res) => {
  const { name, vendor_id, unit_price, quantity } = req.body;

  if (!name || unit_price === undefined || quantity === undefined) {
    return res.status(400).json({
      message: "Name, unit_price, and quantity are required"
    });
  }

  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({
      message: "Name must be a non-empty string"
    });
  }

  if (typeof unit_price !== "number" || unit_price <= 0) {
    return res.status(400).json({
      message: "Unit price must be a positive number"
    });
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    return res.status(400).json({
      message: "Quantity must be a non-negative integer"
    });
  }

  const sql = `
    INSERT INTO products (name, vendor_id, unit_price, quantity)
    VALUES (?, ?, ?, ?)
  `;

  db.query(
    sql,
    [name.trim(), vendor_id || null, unit_price, quantity],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to create product",
          error: err.message
        });
      }

      res.status(201).json({
        message: "Product created successfully",
        productId: result.insertId
      });
    }
  );
};

// UPDATE PRODUCT
exports.updateProduct = (req, res) => {
  const { id } = req.params;
  const { name, vendor_id, unit_price, quantity } = req.body;

  if (!name || unit_price === undefined || quantity === undefined) {
    return res.status(400).json({
      message: "Name, unit_price, and quantity are required"
    });
  }

  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({
      message: "Name must be a non-empty string"
    });
  }

  if (typeof unit_price !== "number" || unit_price <= 0) {
    return res.status(400).json({
      message: "Unit price must be a positive number"
    });
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    return res.status(400).json({
      message: "Quantity must be a non-negative integer"
    });
  }

  const sql = `
    UPDATE products
    SET name = ?, vendor_id = ?, unit_price = ?, quantity = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [name.trim(), vendor_id || null, unit_price, quantity, id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to update product",
          error: err.message
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Product not found"
        });
      }

      res.json({
        message: "Product updated successfully"
      });
    }
  );
};

// DELETE PRODUCT
exports.deleteProduct = (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM products WHERE id = ?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to delete product",
        error: err.message
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json({
      message: "Product deleted successfully"
    });
  });
};
