# Plan: Redesain UI/UX DompetKu (Modern, Gaul, Estetik, Ramah Pengguna)

> Status: **Draft, menunggu persetujuan**. Belum ada kode yang diubah.
> Aturan tetap: **tanpa gradasi**, **tidak push ke GitHub** sebelum diminta, bahasa UI Indonesia.

---

## 1. Tujuan

- Tampilan modern, segar, dan konsisten di desktop maupun mobile web.
- Mudah dipakai: aksi utama jelas, teks nyaman dibaca, target sentuh besar.
- Tidak terkesan template AI: tanpa badge dekoratif, tombol ganda, atau ruang kosong tak berguna.

## 2. Kondisi Saat Ini (Hasil Audit)

| Area | Masalah |
|---|---|
| Visual | Semua halaman berupa kartu putih dengan border tipis. Datar dan hierarkinya lemah. |
| Warna | Hardcoded di banyak file (`emerald-700`, `sky-50`, `rose-50`). Token di `globals.css` hampir tidak dipakai. |
| Komponen | Tombol, kartu, chip, input, dan badge ditulis ulang di tiap halaman. |
| Tipografi | Banyak teks 10-11px. Angka saldo belum menjadi fokus. |
| Mobile | Header Dashboard memuat 3 tombol. Filter Riwayat padat. Tombol Simpan jauh di bawah. |
| State | Tidak ada empty state ramah, skeleton loading, atau transisi halus. |

## 3. Arah Desain

> Pilihan di bawah adalah **rekomendasi**. Ubah di bagian "Keputusan" jika berbeda.

- **Warna (solid, tanpa gradasi):**
  - Dasar: krem-putih hangat `#FAF8F4`, permukaan kartu `#FFFFFF`.
  - Teks/kartu utama: hitam pekat `#111413`.
  - Aksen: hijau lime/mint `#B6F36A` (tombol utama, highlight) dengan teks hitam di atasnya.
  - Pemasukan: hijau `#16A34A`. Pengeluaran: coral `#F0614E`. Transfer: biru `#3B82F6`. Koreksi/Reset: abu netral `#6B7280`.
- **Bentuk:** kartu `rounded-3xl`, tombol dan chip `rounded-full`. Pemisahan lewat warna latar, bukan garis abu tipis.
- **Tipografi:** angka saldo 32-40px tebal sebagai fokus. Teks minimum 12-13px. Judul bagian jelas.
- **Gaya bahasa:** santai tapi sopan (contoh: "Halo, Indra", "Belum ada transaksi, yuk catat yang pertama").
- **Ikon kategori:** emoji dalam lingkaran berwarna, menggantikan huruf awal.
- **Interaksi:** hover dan tekan halus (`active:scale`), angka saldo naik pelan saat dimuat, modal dan toast beranimasi lembut. Hormati `prefers-reduced-motion`.

## 4. Tahapan Kerja

### Tahap 1: Design System
**File:** `app/globals.css`, `components/ui/*`
- Rapikan token: warna, radius, bayangan, ukuran font. Hapus token yang tidak terpakai.
- Buat komponen dasar baru: `Button`, `Card`, `Badge`, `Input`, `Chip`, `EmptyState`, `Skeleton`.
- Pertahankan `ConfirmDialog`, `ToastProvider`, `ProgressBar` (hanya disesuaikan gayanya).
- **Selesai jika:** semua komponen dasar dapat dipakai ulang dan `tsc` lolos.

### Tahap 2: Navigasi & Layout
**File:** `components/layout/Navbar.tsx`, `app/(app)/layout.tsx`
- Navbar lebih ringan dengan indikator halaman aktif yang jelas.
- Hamburger mobile menjadi drawer penuh yang rapi, tombol "Catat" menonjol.
- Seragamkan lebar konten dan jarak antar bagian.
- **Selesai jika:** navigasi nyaman di 375px, 768px, dan 1440px.

### Tahap 3: Dashboard
**File:** `components/dashboard/DashboardClient.tsx`
- Kartu saldo utama gelap dan besar dengan tombol sembunyikan saldo.
- Pemasukan dan pengeluaran dalam 2 kartu ringkas dengan persentase vs bulan lalu.
- Grafik arus kas dengan tooltip dan legenda lebih bersih.
- Dompet jadi kartu bergaya kartu bank (warna solid).
- Aksi dompet (Transfer, Koreksi, Reset) dipindah ke menu titik tiga.
- Daftar transaksi terbaru lebih lega, dengan emoji kategori.
- **Selesai jika:** header Dashboard hanya memuat 1 aksi utama dan mobile tidak berdesakan.

### Tahap 4: Catat Transaksi
**File:** `components/transactions/NewTransactionClient.tsx`
- Input nominal besar dengan tombol nominal cepat.
- Kategori sebagai chip beremoji tanpa teks terpotong.
- Pilihan dompet horizontal yang bisa digeser.
- Tombol Simpan menempel di bawah layar pada mobile.
- **Selesai jika:** transaksi bisa dicatat dengan satu tangan di mobile.

### Tahap 5: Riwayat Transaksi
**File:** `components/transactions/TransactionsClient.tsx`
- Filter jadi satu baris chip yang bisa digeser. Filter lanjutan di panel/drawer pada mobile.
- Daftar dikelompokkan per hari dengan subtotal.
- Hapus lewat menu baris (bukan tombol yang mudah tersentuh), tetap dengan konfirmasi.
- **Selesai jika:** filter tidak lebih dari 1-2 baris di mobile.

### Tahap 6: Auth, Modal, State
**File:** `app/auth/*`, `components/wallets/*`, `components/categories/*`
- Halaman login dan daftar dibuat lebih hangat dan modern.
- Seragamkan modal Transfer, Koreksi, Reset, Tambah Dompet, Tambah Kategori.
- Tambah `loading.tsx` berbasis skeleton dan empty state yang ramah.

### Tahap 7: Verifikasi
- `npx tsc --noEmit` dan `npm run build` lolos.
- Uji manual di 375px, 768px, 1440px.
- Cek kontras warna (minimal WCAG AA), target sentuh minimal 44px, dan navigasi keyboard.
- Pastikan `grep gradient` tidak menemukan apa pun.

## 5. Tidak Diubah

- Logika Supabase dan RPC (`wallet-ops.ts`, migrasi SQL).
- Aturan perhitungan: transfer, koreksi, dan reset saldo tidak dihitung sebagai pemasukan/pengeluaran.
- Batas sesi login 6 jam dan alert konfirmasi untuk tindakan krusial.
- Progress bar saat memuat atau mengunggah data.
- Konfigurasi build (`postcss.config.mjs`, script `next build`).

## 6. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Perubahan menyentuh banyak file | Kerjakan bertahap, `tsc` dan build di setiap tahap. |
| Emoji tampil berbeda antar perangkat | Sediakan fallback huruf awal bila kategori belum punya emoji. |
| Kontras teks di atas warna lime kurang | Selalu pakai teks hitam di atas aksen lime. |
| Build Vercel gagal | Uji `npm run build` sebelum commit. |

## 7. Keputusan yang Dibutuhkan

- [ ] **Warna aksen:** (a) lime/mint + hitam pekat *(rekomendasi)* atau (b) emerald lebih tegas
- [ ] **Latar:** (a) krem hangat *(rekomendasi)* atau (b) putih dengan opsi mode gelap
- [ ] **Emoji kategori & teks santai:** setuju *(rekomendasi)* / tetap formal
- [ ] **Cakupan:** bertahap, mulai tahap 1-3 lalu review *(rekomendasi)* / semua sekaligus
- [ ] **Git:** tetap lokal sampai diminta push *(default)*

## 8. Urutan Eksekusi (Setelah Disetujui)

```
Tahap 1 -> Tahap 2 -> Tahap 3 -> [Review Anda] -> Tahap 4 -> Tahap 5 -> Tahap 6 -> Tahap 7
```
