/**
 * Validasi input untuk Approval
 */

exports.validateApproveRequest = (req, res, next) => {
  const { note } = req.body;

  const errors = [];

  // note optional, tapi jika ada harus string
  if (note && typeof note !== 'string') {
    errors.push("note harus string");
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

exports.validateRejectRequest = (req, res, next) => {
  const { note } = req.body;

  const errors = [];

  // note WAJIB saat reject
  if (!note || typeof note !== 'string' || note.trim() === '') {
    errors.push("note wajib diisi saat reject");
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
