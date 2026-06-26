const jwt = require("jsonwebtoken"); // ambil library jwt buat verifikasi token
require("dotenv").config(); // ambil variabel dari file .env

const verifyToken = (req, res, next) => { // middleware buat cek token
  const authHeader = req.headers.authorization; // ambil token dari header

  if (!authHeader) { // kalo header token nggak ada
    return res.status(401).json({ // balikin error
      message: "Token is required"
    });
  }

  const token = authHeader.split(" ")[1]; // ambil token dari format "Bearer <token>"

  if (!token) { // kalo token kosong
    return res.status(401).json({ // balikin error
      message: "Invalid token format"
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // verifikasi token pakai secret
    req.user = decoded; // simpan data user di req.user
    next(); // lanjut ke route berikutnya
  } catch (error) { // kalo token invalid atau expired
    res.status(403).json({ // balikin error
      message: "Invalid or expired token"
    });
  }
};

module.exports = verifyToken; // export middleware biar bisa dipakai di route lain