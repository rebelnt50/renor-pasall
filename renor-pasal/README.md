# Renor Pasal

Daftar pasal dengan peran **Owner**, **Admin**, dan **Tamu**. Tanpa dependensi: tidak perlu `npm install`.

## Menjalankan di VS Code
1. Pasang Node.js (versi 18 atau lebih baru) dari nodejs.org.
2. Buka folder ini di VS Code (File, lalu Open Folder).
3. Buka `server.js` dan ganti `emailanda@gmail.com` dengan Gmail Anda. Akun yang mendaftar dengan email itu otomatis menjadi **Owner**.
4. Buka Terminal di VS Code (Ctrl+`), lalu jalankan: `node server.js`
5. Buka http://localhost:3000, klik tombol ☰ di pojok kanan atas, lalu **Daftar** dengan Gmail Owner tadi.

## Peran
| Peran | Hak |
|---|---|
| Owner | Semua: pasal, ayat, judul, legenda, dan kelola pengguna |
| Admin | Tambah dan ubah pasal, tambah, ubah, dan hapus ayat. Tidak bisa hapus pasal, ubah judul, atau kelola pengguna |
| Tamu | Hanya melihat dan mencari |

Siapa pun yang membuka tanpa login adalah Tamu. Orang yang mendaftar otomatis menjadi Tamu dan muncul di menu ☰ Owner, tempat Anda memilih Admin atau Tamu untuk mereka.

## File
- `server.js`: server, login, dan penyimpanan
- `public/index.html`: tampilan website
- `data.json`: isi pasal (berubah saat diedit)
- `users.json`: daftar akun (dibuat otomatis, kata sandi disimpan sebagai hash)

## Agar bisa diakses orang lain
GitHub Pages tidak bisa menjalankan server Node. Gunakan hosting yang mendukung Node, misalnya Render, Railway, atau VPS. Atur variabel `OWNER_EMAIL` di sana dan pakai HTTPS. Pastikan folder penyimpanan (`data.json` dan `users.json`) tidak terhapus saat deploy ulang.

## Catatan
- Email tidak diverifikasi, jadi siapa pun bisa mendaftar dengan email apa saja. Peran Owner dijaga lewat `OWNER_EMAIL`, jadi daftarkan akun Owner lebih dulu sebelum link dibagikan.
- Sesi login disimpan di memori, jadi semua orang harus login lagi setelah server restart.
