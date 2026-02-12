
# Video Dataset Recorder App 📹

Aplikasi web berbasis React & Node.js untuk merekam dataset video (wajah & suara) sesuai skrip teks, lalu mengunggahnya secara otomatis ke server remote menggunakan SCP/SSH.

Fitur Utama:
- 🎥 Recording: Merekam video webm dengan preview terbalik (mirror).
- 📝 Scripting: Input teks skrip target untuk dibaca user.
- 🗣️ Speech Recognition: Menampilkan transkrip AI realtime saat merekam.
- 💾 Auto-Save Config: Menyimpan IP/User/Password server di browser (LocalStorage) agar tidak perlu ketik ulang.
- 🚀 SCP Upload: Mengupload video langsung ke server Linux via SSH (menggunakan `sshpass`).
- 📱 Mobile Support: Bisa dibuka dari HP Android/iOS dalam satu jaringan WiFi.

## 🛠️ Prasyarat (Wajib)

Sebelum menjalankan, pastikan di Laptop/PC (Server) sudah terinstall:

1. Node.js (v20 ke atas)
2. SSHPASS (Wajib untuk fitur upload otomatis)
   
   Jika menggunakan Linux (Ubuntu/Debian), install dengan:
   ```bash
   sudo apt update
   sudo apt install sshpass ```

## 📦 Instalasi

1. Clone repository ini.
2. Install dependencies (gabungan frontend dan backend):
3. npm install



3. Pastikan folder upload sementara tersedia:
```bash
mkdir -p server/temp_uploads
```



## 🚀 Cara Menjalankan

Anda perlu menjalankan dua terminal secara bersamaan.

### Terminal 1: Backend Server (Uploader)

Ini bertugas menjembatani file dari browser ke perintah SCP sistem.

```bash
node server/uploader.js
```

*Output: 🚀 System-Native Uploader running on http://localhost:3001*

### Terminal 2: Frontend (React UI)

Opsi A: Hanya untuk di Laptop ini (Localhost)

```bash
npm run dev

```

Opsi B: Agar bisa dibuka di HP/Laptop lain (Satu WiFi)

```bash
npm run dev -- --host

```

*Output: Network: http://192.168.x.x:5173 (Gunakan IP ini di HP)*

---

## 📱 Panduan Penggunaan (Mobile/LAN)

Jika ingin merekam menggunakan kamera HP namun file diproses di Laptop:

1. Pastikan Laptop dan HP terhubung ke WiFi yang sama.
2. Jalankan Frontend dengan perintah Opsi B di atas.
3. Cek IP Laptop Anda (misal: `192.168.1.10`).
4. Buka file `src/App.jsx`, cari baris `fetch` dan pastikan mengarah ke IP Laptop, bukan localhost:
```javascript
// Ganti http://localhost:3001 menjadi IP Laptop
const uploadUrl = '[http://192.168.1.10:3001/upload-ssh](http://192.168.1.10:3001/upload-ssh)'; 

```


5. Buka browser di HP (Chrome/Safari), ketik alamat: `http://192.168.1.10:5173`.
6. Izinkan akses Kamera & Mikrofon.

## ⚙️ Konfigurasi SSH (Di Aplikasi)

Di dalam aplikasi, klik tombol SSH Config dan isi:

* Host IP: IP Server tujuan tempat menyimpan dataset (misal: `192.168.0.103`).
* Username: Username SSH server (misal: `alim`).
* Password: Password SSH user tersebut.
* Remote Path: Folder tujuan di server (misal: `/home/alim/dataset/`).

*Data ini akan tersimpan otomatis di browser Anda.*

## ⚠️ Troubleshooting

Upload Gagal "Authentication Failed"?

* Pastikan password benar.
* Pastikan sshpass sudah terinstall di laptop yang menjalankan `node uploader.js`.
* Coba upload manual via terminal dulu untuk memastikan koneksi lancar:
```bash
sshpass -p 'passwordmu' scp file.txt user@ip:/path/

```



Jika Kamera tidak muncul HP?

* Pastikan Anda membuka link dengan `http://` (bukan https), dan browser mungkin meminta izin "Insecure origin" atau pastikan setting permission browser diizinkan.
