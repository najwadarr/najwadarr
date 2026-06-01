/**
 * Validasi input untuk Vendor
 */

exports.validateCreateVendor = (req, res, next) => {
  const { name, address, phone } = req.body;

  const errors = [];

  // Validasi mandatory fields
  if (!name || typeof name !== 'string' || name.trim() === '') {
    errors.push("name wajib diisi dan harus string");
  }

  // Validasi optional fields
  if (address && typeof address !== 'string') {
    errors.push("address harus string");
  }

  if (phone && typeof phone !== 'string') {
    errors.push("phone harus string");
  }

  // Return error jika ada
  if (errors.length > 0) {
    return res.status(400).json({
      message: "Validasi gagal",
      errors
    });
  }

  next();
};

exports.validateUpdateVendor = (req, res, next) => {
  const { name, address, phone } = req.body;

  const errors = [];

  // name mandatory saat update
  if (!name || typeof name !== 'string' || name.trim() === '') {
    errors.push("name wajib diisi dan harus string");
  }

  // Validasi optional fields
  if (address && typeof address !== 'string') {
    errors.push("address harus string");
  }

  if (phone && typeof phone !== 'string') {
    errors.push("phone harus string");
  }

  // Return error jika ada
  if (errors.length > 0) {
    return res.status(400).json({
      message: "Validasi gagal",
      errors
    });
  }

  next();
};
