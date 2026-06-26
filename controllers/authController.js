const bcrypt = require("bcrypt"); // ambil library bcrypt buat enkripsi password
const jwt = require("jsonwebtoken"); // ambil library jwt buat bikin token login
const { db } = require("../config/db"); // ambil koneksi database dari config

// ===============================
// REGISTER USER
// ===============================
exports.register = async (req, res) => { // fungsi buat daftar user baru
  try { // coba jalankan proses register
    const { name, email, password, role_id } = req.body; // ambil data dari body request

    if (!name || !email || !password || !role_id) { // cek data wajib sudah diisi atau belum
      return res.status(400).json({ // kirim respon kalau data kurang
        message: "Name, email, password, and role_id are required" // pesan data wajib diisi
      });
    }

    if (typeof name !== "string" || name.trim() === "") { // cek nama harus teks dan tidak kosong
      return res.status(400).json({ // kirim respon kalau nama salah
        message: "Name must be a non-empty string" // pesan nama harus valid
      });
    }

    if (typeof email !== "string") { // cek email harus berbentuk teks
      return res.status(400).json({ // kirim respon kalau email salah
        message: "Email must be a string" // pesan email harus teks
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // pola buat cek format email
    if (!emailRegex.test(email)) { // cek email sesuai format atau tidak
      return res.status(400).json({ // kirim respon kalau format email salah
        message: "Email format is invalid. Please use format: example@gmail.com" // pesan email tidak valid
      });
    }

    if (typeof password !== "string" || password.length < 6) { // cek password harus teks dan minimal 6 karakter
      return res.status(400).json({ // kirim respon kalau password salah
        message: "Password must be a string with minimum 6 characters" // pesan password harus valid
      });
    }

    const roleIdNumber = Number(role_id); // ubah role_id jadi angka

    if (
      !Number.isInteger(roleIdNumber) || // cek role_id harus angka bulat
      roleIdNumber <= 0 // cek role_id harus lebih dari 0
    ) {
      return res.status(400).json({ // kirim respon kalau role_id salah
        message: "Role ID must be a positive integer" // pesan role_id harus angka positif
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10); // enkripsi password biar aman

    // query buat tambah user baru
    const sql = `
      INSERT INTO users (name, email, password, role_id)
      VALUES (?, ?, ?, ?)
    `;

    const [result] = await db().query(sql, [ // jalankan query insert user
      name.trim(), // rapikan nama dari spasi
      email.toLowerCase(), // ubah email jadi huruf kecil
      hashedPassword, // simpan password yang sudah dienkripsi
      roleIdNumber // simpan role_id yang sudah jadi angka
    ]);

    res.status(201).json({ // kirim respon register berhasil
      message: "User registered successfully", // pesan sukses
      userId: result.insertId // id user yang baru dibuat
    });
  } catch (error) { // tangkap error kalau ada
    if (error.code === "ER_DUP_ENTRY") { // cek kalau email sudah terdaftar
      return res.status(409).json({ // kirim respon konflik
        message: "Email already registered" // pesan email sudah ada
      });
    }

    res.status(500).json({ // kirim respon error server
      message: "Register failed", // pesan register gagal
      error: error.message // detail error
    });
  }
};

// ===============================
// LOGIN USER
// ===============================
exports.login = async (req, res) => { // fungsi buat login user
  try { // coba jalankan proses login
    const { email, password } = req.body; // ambil email dan password dari body

    if (!email || !password) { // cek email dan password sudah diisi
      return res.status(400).json({ // kirim respon kalau kurang
        message: "Email and password are required" // pesan wajib diisi
      });
    }

    // query buat cari user berdasarkan email
    const sql = `
      SELECT 
        users.id, 
        users.name, 
        users.email, 
        users.password, 
        roles.name AS role
      FROM users
      JOIN roles ON users.role_id = roles.id
      WHERE users.email = ?
    `;

    const [results] = await db().query(sql, [email.toLowerCase()]); // jalankan query cari user

    if (results.length === 0) { // cek user ada atau tidak
      return res.status(404).json({ // kirim respon kalau user tidak ada
        message: "User not found" // pesan user tidak ditemukan
      });
    }

    const user = results[0]; // ambil data user pertama

    const isPasswordValid = await bcrypt.compare(password, user.password); // cocokkan password input dengan password database

    if (!isPasswordValid) { // cek password benar atau salah
      return res.status(401).json({ // kirim respon kalau password salah
        message: "Invalid password" // pesan password salah
      });
    }

    const token = jwt.sign( // bikin token login
      {
        id: user.id, // isi token dengan id user
        email: user.email, // isi token dengan email user
        role: user.role // isi token dengan role user
      },
      process.env.JWT_SECRET, // pakai secret dari .env
      {
        expiresIn: "1h" // token berlaku 1 jam
      }
    );

    res.json({ // kirim respon login berhasil
      message: "Login successful", // pesan sukses login
      token, // kirim token ke user
      user: { // kirim data user
        id: user.id, // id user
        name: user.name, // nama user
        email: user.email, // email user
        role: user.role // role user
      }
    });
  } catch (error) { // tangkap error login
    res.status(500).json({ // kirim respon error server
      message: "Login failed", // pesan login gagal
      error: error.message // detail error
    });
  }
};

// ===============================
// PROFILE
// ===============================
exports.profile = (req, res) => { // fungsi buat lihat profile user
  res.json({ // kirim data profile
    message: "Profile accessed successfully", // pesan berhasil akses profile
    user: req.user // data user dari token
  });
};

// ===============================
// GET ALL USERS
// ===============================
exports.getAllUsers = async (req, res) => { // fungsi buat ambil semua user
  try { // coba ambil data user
    // query buat ambil semua user
    const sql = `
      SELECT 
        users.id, 
        users.name, 
        users.email, 
        roles.name AS role, 
        users.created_at
      FROM users
      JOIN roles ON users.role_id = roles.id
      ORDER BY users.id ASC
    `;

    const [results] = await db().query(sql); // jalankan query ambil user

    res.json({ // kirim respon sukses
      message: "Users retrieved successfully", // pesan data berhasil diambil
      data: results // isi data user
    });
  } catch (error) { // tangkap error
    res.status(500).json({ // kirim respon error server
      message: "Failed to get users", // pesan gagal ambil user
      error: error.message // detail error
    });
  }
};

// ===============================
// GET USER BY ID
// ===============================
exports.getUserById = async (req, res) => { // fungsi buat ambil user berdasarkan id
  try { // coba ambil data user
    const { id } = req.params; // ambil id dari parameter url

    // query buat cari user berdasarkan id
    const sql = `
      SELECT 
        users.id, 
        users.name, 
        users.email, 
        roles.name AS role, 
        users.created_at
      FROM users
      JOIN roles ON users.role_id = roles.id
      WHERE users.id = ?
    `;

    const [results] = await db().query(sql, [id]); // jalankan query cari user

    if (results.length === 0) { // cek user ada atau tidak
      return res.status(404).json({ // kirim respon kalau user tidak ada
        message: "User not found" // pesan user tidak ditemukan
      });
    }

    res.json({ // kirim respon sukses
      message: "User retrieved successfully", // pesan user berhasil diambil
      data: results[0] // kirim data user pertama
    });
  } catch (error) { // tangkap error
    res.status(500).json({ // kirim respon error server
      message: "Failed to get user", // pesan gagal ambil user
      error: error.message // detail error
    });
  }
};

// ===============================
// UPDATE USER
// ===============================
exports.updateUser = async (req, res) => { // fungsi buat update data user
  try { // coba update user
    const { id } = req.params; // ambil id user dari url
    const { name, email, role_id } = req.body; // ambil data baru dari body

    if (!name || !email || !role_id) { // cek data wajib sudah diisi
      return res.status(400).json({ // kirim respon kalau data kurang
        message: "Name, email, and role_id are required" // pesan data wajib diisi
      });
    }

    const roleIdNumber = Number(role_id); // ubah role_id jadi angka

    if (!Number.isInteger(roleIdNumber) || roleIdNumber <= 0) { // cek role_id harus angka positif
      return res.status(400).json({ // kirim respon kalau role_id salah
        message: "Role ID must be a positive integer" // pesan role_id harus valid
      });
    }

    // query buat update user
    const sql = `
      UPDATE users
      SET name = ?, email = ?, role_id = ?
      WHERE id = ?
    `;

    const [result] = await db().query(sql, [ // jalankan query update
      name.trim(), // rapikan nama dari spasi
      email.toLowerCase(), // ubah email jadi huruf kecil
      roleIdNumber, // role_id yang sudah jadi angka
      id // id user yang mau diupdate
    ]);

    if (result.affectedRows === 0) { // cek apakah ada data yang berubah
      return res.status(404).json({ // kirim respon kalau user tidak ada
        message: "User not found" // pesan user tidak ditemukan
      });
    }

    res.json({ // kirim respon sukses
      message: "User updated successfully" // pesan user berhasil diupdate
    });
  } catch (error) { // tangkap error
    if (error.code === "ER_DUP_ENTRY") { // cek kalau email sudah dipakai
      return res.status(409).json({ // kirim respon konflik
        message: "Email already registered" // pesan email sudah terdaftar
      });
    }

    res.status(500).json({ // kirim respon error server
      message: "Failed to update user", // pesan gagal update user
      error: error.message // detail error
    });
  }
};

// ===============================
// DELETE USER
// ===============================
exports.deleteUser = async (req, res) => { // fungsi buat hapus user
  try { // coba hapus user
    const { id } = req.params; // ambil id user dari url

    const sql = "DELETE FROM users WHERE id = ?"; // query buat hapus user

    const [result] = await db().query(sql, [id]); // jalankan query hapus user

    if (result.affectedRows === 0) { // cek apakah usernya ada
      return res.status(404).json({ // kirim respon kalau user tidak ada
        message: "User not found" // pesan user tidak ditemukan
      });
    }

    res.json({ // kirim respon sukses
      message: "User deleted successfully" // pesan user berhasil dihapus
    });
  } catch (error) { // tangkap error
    res.status(500).json({ // kirim respon error server
      message: "Failed to delete user", // pesan gagal hapus user
      error: error.message // detail error
    });
  }
};

// ===============================
// GET ALL ROLES
// ===============================
exports.getAllRoles = async (req, res) => { // fungsi buat ambil semua role
  try { // coba ambil data role
    const sql = "SELECT id, name FROM roles ORDER BY id ASC"; // query buat ambil semua role

    const [results] = await db().query(sql); // jalankan query ambil role

    res.json({ // kirim respon sukses
      message: "Roles retrieved successfully", // pesan role berhasil diambil
      data: results // isi data role
    });
  } catch (error) { // tangkap error
    res.status(500).json({ // kirim respon error server
      message: "Failed to get roles", // pesan gagal ambil role
      error: error.message // detail error
    });
  }
};