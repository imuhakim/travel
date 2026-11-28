# JalanBersama

Perancang itinerari dan kalkulator kos perjalanan untuk traveller DIY.

- Mula dengan penginapan (tanda "dekat stesen"), kemudian susun aktiviti hari demi hari.
- Setiap aktiviti ada masa, tempat (pautan Google Maps), kategori dan harga seorang atau sekumpulan.
- Tukar mata wang destinasi ke RM dengan kadar yang boleh diubah.
- Ringkasan: jumlah, kos seorang, kos harian, baki bajet, pecahan ikut kategori dan ikut hari.
- Laluan Google Maps sehari, salin ringkasan untuk WhatsApp, sandaran/import trip.
- Data disimpan dalam pelayar (localStorage). Tiada server, tiada API berbayar.

Struktur:
- `index.html` — landing page (https://jalanbersama.jagung.my)
- `app/` — aplikasi JalanBersama (https://jalanbersama.jagung.my/app/)
- `api/` — backend PHP + MySQL (akaun, sync, kongsi, lampiran)

Push ke `main` auto-deploy ke Hostinger.
