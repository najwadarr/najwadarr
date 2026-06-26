-- Initial schema for procurement-approval-api

-- buat tabel roles untuk menyimpan jenis role user
CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id role, otomatis nambah sendiri
  name VARCHAR(50) NOT NULL UNIQUE -- nama role, tidak boleh kosong dan harus unik
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4; -- pakai engine InnoDB dan charset utf8mb4

-- buat tabel users untuk menyimpan data user
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id user, otomatis nambah sendiri
  name VARCHAR(150) NOT NULL, -- nama user
  email VARCHAR(255) NOT NULL UNIQUE, -- email user, harus unik
  password VARCHAR(255) NOT NULL, -- password user
  role_id INT NOT NULL, -- id role user
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- waktu user dibuat
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT ON UPDATE CASCADE -- relasi ke tabel roles
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- buat tabel vendors untuk menyimpan data vendor
CREATE TABLE IF NOT EXISTS vendors (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id vendor
  name VARCHAR(200) NOT NULL, -- nama vendor
  address TEXT, -- alamat vendor
  phone VARCHAR(50), -- nomor telepon vendor
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP -- waktu vendor dibuat
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- buat tabel products untuk menyimpan data produk
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id produk
  vendor_id INT, -- id vendor yang punya produk
  name VARCHAR(200) NOT NULL, -- nama produk
  unit_price DECIMAL(15,2) DEFAULT 0, -- harga satuan produk
  quantity INT DEFAULT 0, -- jumlah stok produk
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- waktu produk dibuat
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE SET NULL -- relasi ke vendor
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- buat tabel procurements untuk menyimpan pengajuan procurement
CREATE TABLE IF NOT EXISTS procurements (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id pengajuan
  requester_id INT NOT NULL, -- id user yang mengajukan
  vendor_id INT, -- id vendor yang dipilih
  item_name VARCHAR(255) NOT NULL, -- nama barang yang diajukan
  item_description TEXT, -- deskripsi barang
  quantity INT NOT NULL DEFAULT 1, -- jumlah barang
  unit_price DECIMAL(15,2) NOT NULL DEFAULT 0, -- harga satuan
  total_price DECIMAL(18,2) NOT NULL DEFAULT 0, -- total harga
  status VARCHAR(50) NOT NULL DEFAULT 'submitted', -- status pengajuan
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- waktu pengajuan dibuat
  FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE, -- relasi ke user requester
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE SET NULL -- relasi ke vendor
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- buat tabel approvals untuk menyimpan riwayat approve/reject
CREATE TABLE IF NOT EXISTS approvals (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id approval
  procurement_id INT NOT NULL, -- id pengajuan procurement
  approver_id INT NOT NULL, -- id user yang approve/reject
  role VARCHAR(50) NOT NULL, -- role yang melakukan approval
  action VARCHAR(20) NOT NULL, -- approve / reject
  note TEXT, -- catatan approval
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- waktu approval dibuat
  FOREIGN KEY (procurement_id) REFERENCES procurements(id) ON DELETE CASCADE, -- relasi ke procurement
  FOREIGN KEY (approver_id) REFERENCES users(id) ON DELETE SET NULL -- relasi ke user approver
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- buat tabel purchase_orders untuk menyimpan PO
CREATE TABLE IF NOT EXISTS purchase_orders (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id purchase order
  procurement_id INT NOT NULL, -- id pengajuan procurement
  vendor_id INT, -- id vendor
  date DATE, -- tanggal PO
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- waktu PO dibuat
  FOREIGN KEY (procurement_id) REFERENCES procurements(id) ON DELETE CASCADE, -- relasi ke procurement
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE SET NULL -- relasi ke vendor
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- buat tabel goods_receipt untuk menyimpan barang yang diterima
CREATE TABLE IF NOT EXISTS goods_receipt (
  id INT AUTO_INCREMENT PRIMARY KEY, -- id penerimaan barang
  po_id INT NOT NULL, -- id purchase order
  item_id INT, -- id produk/barang
  quantity_received INT NOT NULL DEFAULT 0, -- jumlah barang yang diterima
  date_received DATE, -- tanggal barang diterima
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- waktu data dibuat
  FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE, -- relasi ke purchase order
  FOREIGN KEY (item_id) REFERENCES products(id) ON DELETE SET NULL -- relasi ke produk
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed minimal roles
INSERT IGNORE INTO roles (name) VALUES ('admin'),('requester'),('supervisor'),('finance'),('purchasing'),('warehouse'); -- isi role awal kalau belum ada