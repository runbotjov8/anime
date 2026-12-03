# HAIZENIME

Starter website katalog anime pribadi dengan tema hitam-merah.

## Jalankan
Buka `index.html` langsung di browser, atau jalankan server lokal:
```bash
python -m http.server 8000
```
Lalu buka `http://localhost:8000`.

## Isi saat ini
- Responsive homepage dan katalog
- Search dan filter genre
- Detail anime
- Watchlist tersimpan di localStorage
- Video player untuk URL video yang legal dan memang boleh kamu gunakan

## Tentang scraper
Versi ini sengaja tidak menghubungkan scraper ke Samehadaku atau mengekstrak episode/stream berhak cipta dari situs tersebut. Aku bisa bantu membuat adapter scraper untuk sumber yang mengizinkan crawling/API, misalnya katalog milik sendiri, sumber metadata berlisensi terbuka, atau situs yang memberi izin tertulis.

Untuk versi backend berikutnya, struktur yang disarankan:
- `server/` — API dan scraper adapter
- `server/sources/` — adapter per sumber yang diizinkan
- `server/cache/` — cache metadata agar tidak membebani sumber
- `public/` — frontend

Jangan menyimpan kredensial atau cookie akun di frontend.
