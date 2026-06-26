const authorizeRoles = (...allowedRoles) => { // bikin middleware buat batasi akses berdasarkan role
  return (req, res, next) => { // fungsi yang jalan saat route diakses
    if (!req.user) { // cek user sudah login atau belum
      return res.status(401).json({ // kirim error kalau belum login
        message: "User belum login atau token tidak valid"
      });
    }

    if (!allowedRoles.includes(req.user.role)) { // cek role user boleh akses atau nggak
      return res.status(403).json({ // kirim error kalau role tidak punya akses
        message: "Access denied. Role tidak memiliki akses."
      });
    }

    next(); // lanjut ke proses berikutnya kalau role sesuai
  };
};

module.exports = authorizeRoles; // export middleware biar bisa dipakai di route lain