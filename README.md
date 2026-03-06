# Microservice CRUD App

## Deskripsi
Aplikasi ini merupakan aplikasi CRUD berbasis microservice yang menggunakan Node.js sebagai backend API, PostgreSQL sebagai database, dan MinIO sebagai object storage untuk menyimpan file gambar.

## Teknologi yang Digunakan
- Node.js
- Express
- PostgreSQL
- MinIO
- Docker
- Docker Compose
- Nginx

## Cara Menjalankan Aplikasi

1. Masuk ke folder project
2. Jalankan docker compose

docker compose up -d

3. Akses aplikasi melalui browser

http://localhost

## Endpoint API

| Method | Endpoint | Fungsi |
|------|------|------|
| POST | /users | Menambah data pengguna |
| GET | /users | Menampilkan semua pengguna |
| GET | /users/:id | Detail pengguna |
| PUT | /users/:id | Update pengguna |
| DELETE | /users/:id | Hapus pengguna |
