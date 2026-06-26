/**
 * Validasi input untuk Vendor
 */

// validasi saat buat vendor baru
exports.validateCreateVendor = (req, res, next) => {
  const { name, address, phone } = req.body; // ambil data dari body

  const errors = []; // tempat nyimpen error

  // Validasi mandatory fields
  if (!name || typeof name !== 'string' || name.trim() === '') { // cek name wajib dan harus teks
    errors.push("name wajib diisi dan harus string"); // tambah error
  }

  // Validasi optional fields
  if (address && typeof address !== 'string') { // kalau ada address, harus teks
    errors.push("address harus string"); // tambah error
  }

  if (phone && typeof phone !== 'string') { // kalau ada phone, harus teks
    errors.push("phone harus string"); // tambah error
  }

  // Return error jika ada
  if (errors.length > 0) { // kalau ada error
    return res.status(400).json({ // kirim respon validasi gagal
      message: "Validasi gagal",
      errors
    });
  }

  next(); // lanjut ke controller kalau valid
};

// validasi saat update vendor
exports.validateUpdateVendor = (req, res, next) => {
  const { name, address, phone } = req.body; // ambil data dari body

  const errors = []; // tempat nyimpen error

  // name mandatory saat update
  if (!name || typeof name !== 'string' || name.trim() === '') { // cek name wajib dan harus teks
    errors.push("name wajib diisi dan harus string"); // tambah error
  }

  // Validasi optional fields
  if (address && typeof address !== 'string') { // kalau ada address, harus teks
    errors.push("address harus string"); // tambah error
  }

  if (phone && typeof phone !== 'string') { // kalau ada phone, harus teks
    errors.push("phone harus string"); // tambah error
  }

  // Return error jika ada
  if (errors.length > 0) { // kalau ada error
    return res.status(400).json({ // kirim respon validasi gagal
      message: "Validasi gagal",
      errors
    });
  }

  next(); // lanjut ke controller kalau valid
};