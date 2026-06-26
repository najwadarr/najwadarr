/**
 * Validasi input untuk Approval
 */

// validasi saat approve pengajuan
exports.validateApproveRequest = (req, res, next) => {
  const { note } = req.body; // ambil note dari body

  const errors = []; // simpan error

  // note optional, tapi kalau dikirim harus string
  if (note && typeof note !== 'string') {
    errors.push("note harus string"); // tambah error kalau salah tipe
  }

  // kirim error kalau ada
  if (errors.length > 0) {
    return res.status(400).json({
      message: "Validasi gagal",
      errors
    });
  }

  next(); // lanjut ke controller kalau valid
};

// validasi saat reject pengajuan
exports.validateRejectRequest = (req, res, next) => {
  const { note } = req.body; // ambil note dari body

  const errors = []; // simpan error

  // note wajib diisi saat reject, harus string dan tidak kosong
  if (!note || typeof note !== 'string' || note.trim() === '') {
    errors.push("note wajib diisi saat reject"); // tambah error kalau kosong/salah tipe
  }

  // kirim error kalau ada
  if (errors.length > 0) {
    return res.status(400).json({
      message: "Validasi gagal",
      errors
    });
  }

  next(); // lanjut ke controller kalau valid
};