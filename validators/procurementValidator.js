// validasi saat buat pengajuan procurement
exports.validateCreateProcurement = (req, res, next) => {
  const { vendor_id, product_id, item_name, item_description, quantity, unit_price } = req.body;

  const errors = [];

  // kalau pakai product_id, item_name dan unit_price tidak wajib (diambil dari produk)
  if (!product_id) {
    if (!item_name || typeof item_name !== 'string' || item_name.trim() === '') {
      errors.push("item_name wajib diisi jika tidak menggunakan product_id");
    }
    if (unit_price === undefined || unit_price === null) {
      errors.push("unit_price wajib diisi jika tidak menggunakan product_id");
    } else if (typeof unit_price !== 'number' || unit_price <= 0) {
      errors.push("unit_price harus angka positif (> 0)");
    }
  }

  // quantity tetap wajib apapun
  if (quantity === undefined || quantity === null) {
    errors.push("quantity wajib diisi");
  } else if (typeof quantity !== 'number' || quantity <= 0) {
    errors.push("quantity harus angka positif (> 0)");
  }

  // validasi product_id kalau dikirim
  if (product_id !== undefined && product_id !== null) {
    if (typeof product_id !== 'number' || product_id <= 0) {
      errors.push("product_id harus angka positif");
    }
  }

  // validasi optional fields
  if (item_description && typeof item_description !== 'string') {
    errors.push("item_description harus string");
  }

  if (vendor_id !== undefined && vendor_id !== null) {
    if (typeof vendor_id !== 'number' || vendor_id <= 0) {
      errors.push("vendor_id harus angka positif");
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      message: "Validasi gagal",
      errors
    });
  }

  next();
};

// validasi saat update pengajuan procurement — tidak diubah
exports.validateUpdateProcurement = (req, res, next) => {
  const { vendor_id, item_name, item_description, quantity, unit_price } = req.body;

  const errors = [];

  if (item_name !== undefined) {
    if (typeof item_name !== 'string' || item_name.trim() === '') {
      errors.push("item_name harus string dan tidak kosong");
    }
  }

  if (quantity !== undefined) {
    if (typeof quantity !== 'number' || quantity <= 0) {
      errors.push("quantity harus angka positif (> 0)");
    }
  }

  if (unit_price !== undefined) {
    if (typeof unit_price !== 'number' || unit_price <= 0) {
      errors.push("unit_price harus angka positif (> 0)");
    }
  }

  if (item_description !== undefined) {
    if (typeof item_description !== 'string') {
      errors.push("item_description harus string");
    }
  }

  if (vendor_id !== undefined && vendor_id !== null) {
    if (typeof vendor_id !== 'number' || vendor_id <= 0) {
      errors.push("vendor_id harus angka positif");
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      message: "Validasi gagal",
      errors
    });
  }

  next();
};