# Product Requirements Document (PRD)
# DompetKu — Aplikasi Android Native (Kotlin & Jetpack Compose)

> **Versi Dokumen:** 1.0  
> **Target Platform:** Android Native (Kotlin + Jetpack Compose, Min SDK 26 / Android 8.0+)  
> **Backend & Database:** Supabase (Shared Database 100% Real-Time dengan Web Next.js `https://financetrack-murex.vercel.app`)  
> **Arah Visual:** Identik 1:1 dengan Web DompetKu — Warm Cream, Deep Ink, Vibrant Lime, **100% Flat / Tanpa Gradasi**

---

## 1. Visi & Tujuan Produk

**DompetKu** adalah aplikasi pencatatan keuangan pribadi multi-dompet yang modern, estetik, ringan, dan ramah pengguna. Versi Android Native dibangun menggunakan **Kotlin & Jetpack Compose** dengan tujuan:
1. **Sinkronisasi Penuh dengan Versi Web:** Menggunakan proyek **Supabase** yang sama sehingga akun pengguna, daftar dompet, saldo, kategori, dan riwayat transaksi tersinkronisasi *real-time* antara Web dan Android.
2. **Konsistensi Desain 1:1:** Mengadopsi sistem desain, palet warna, bentuk komponen, ikonografi emoji, dan gaya bahasa santai yang sama persis dengan versi website terbaru.
3. **Keunggulan Native Android:** Performa animasi 60/120fps yang mulus, jangkauan satu tangan (*bottom sheet*), serta dukungan **Android Home Screen Widget** (Jetpack Glance) untuk memantau saldo dan mencatat transaksi dalam satu ketukan.

---

## 2. Sistem Desain (Design System 1:1 dengan Web)

### 2.1 Aturan Emas Visual (Wajib Dipatuhi)
1. **DILARANG MENGGUNAKAN GRADASI (Zero Gradients):** Jangan pernah menggunakan `Brush.linearGradient`, `radialGradient`, atau `sweepGradient` pada kartu, tombol, progress bar, maupun grafik. Seluruh elemen wajib menggunakan warna solid yang tegas.
2. **Bebas "AI Slop":** Hindari badge promosi tidak penting, teks klise berlebihan, ruang kosong menganga, atau duplikasi tombol aksi yang sama dalam satu layar.
3. **Pemisahan Halus:** Gunakan perbedaan warna latar (`Canvas` `#FAF8F4` vs `SurfaceWhite` `#FFFFFF` vs `Ink` `#111413`) dan garis batas tipis hangat (`1.dp`, warna `Line` `#ECE8E0`), bukan bayangan (*elevation shadow*) yang tebal dan kotor.
4. **Kontras Aksen Lime:** Setiap komponen berlatar `Lime` (`#B6F36A`) **wajib** menggunakan teks/ikon berwarna `Ink` (`#111413`), jangan pernah teks putih di atas `Lime`.

### 2.2 Token Warna (`Color.kt`)

| Nama Token | Hex | Compose `Color` | Kegunaan Utama |
| :--- | :--- | :--- | :--- |
| `Canvas` | `#FAF8F4` | `Color(0xFFFAF8F4)` | Latar belakang utama seluruh layar & bottom sheet |
| `SurfaceWhite` | `#FFFFFF` | `Color(0xFFFFFFFF)` | Permukaan kartu konten, header modal, input aktif |
| `Ink` | `#111413` | `Color(0xFF111413)` | Teks utama, kartu Hero Saldo, chip aktif, layar kalkulator |
| `InkSoft` | `#1D2220` | `Color(0xFF1D2220)` | State tekan/hover pada elemen berwarna `Ink` |
| `Lime` | `#B6F36A` | `Color(0xFFB6F36A)` | Tombol CTA utama (`+ Catat`, `Simpan`), kartu Arus Kas |
| `LimeHover` | `#A5E653` | `Color(0xFFA5E653)` | State tekan pada tombol `Lime` |
| `LimeSoft` | `#EEFBD9` | `Color(0xFFEEFBD9)` | Highlight lembut bulan berjalan pada kalender |
| `Line` | `#ECE8E0` | `Color(0xFFECE8E0)` | Border `1.dp` pada kartu putih, pembatas baris (`Divider`) |
| `LineStrong` | `#DDD8CD` | `Color(0xFFDDD8CD)` | Border tombol sekunder/outline & garis handle sheet |
| `NeutralSoft` | `#F0EEE8` | `Color(0xFFF0EEE8)` | Latar tombol ikon sekunder, track progress bar, bubble netral |
| `Muted` | `#6B7068` | `Color(0xFF6B7068)` | Teks sekunder, label form, subjudul |
| `Subtle` | `#9A9E94` | `Color(0xFF9A9E94)` | Placeholder input, slot kosong `----`, teks footer |
| `Gain` | `#15803D` | `Color(0xFF15803D)` | Angka pemasukan, persentase positif |
| `GainSoft` | `#E6F6EA` | `Color(0xFFE6F6EA)` | Lingkaran ikon transaksi pemasukan |
| `Loss` | `#D9442F` | `Color(0xFFD9442F)` | Angka pengeluaran, error, aksi hapus/reset |
| `LossSoft` | `#FCEAE6` | `Color(0xFFFCEAE6)` | Lingkaran ikon pengeluaran, latar tombol hapus/reset |
| `Move` | `#2563EB` | `Color(0xFF2563EB)` | Angka & ikon transaksi Transfer Antar Dompet |
| `MoveSoft` | `#E6EEFD` | `Color(0xFFE6EEFD)` | Lingkaran ikon transaksi transfer |

**Rumus Kontras Teks Otomatis pada Kartu Dompet (`readableOn`):**
Karena kartu dompet memakai warna solid pilihan pengguna, warna teks di atas kartu dihitung dengan:
```kotlin
fun readableContentColor(bgColor: Color): Color {
    val luminance = 0.299f * bgColor.red + 0.587f * bgColor.green + 0.114f * bgColor.blue
    return if (luminance > 0.62f) Color(0xFF111413) else Color.White
}
```

### 2.3 Tipografi (`Type.kt`)
- **Font Display (Judul, Nama Dompet, Seluruh Angka Nominal):** `Plus Jakarta Sans` (`Bold` 700, `ExtraBold` 800).
  - Wajib mengaktifkan angka tabular: `fontFeatureSettings = "tnum"` agar digit Rupiah sejajar vertikal.
- **Font Body (Label, Catatan, Tombol, Filter):** `Inter` (`Regular` 400, `Medium` 500, `SemiBold` 600, `Bold` 700).
- **Skala Ukuran:**
  - Nominal Saldo Utama: `36.sp – 44.sp` (`ExtraBold`)
  - Judul Halaman (`Halo, Indra` / `Riwayat`): `28.sp – 32.sp` (`ExtraBold`)
  - Judul Bagian (`Dompet saya`, `Pengeluaran`): `20.sp` (`ExtraBold`)
  - Nominal Kartu / Baris Transaksi: `15.sp – 22.sp` (`ExtraBold`)
  - Teks Isi & Input: `14.sp` (`Medium` / `Bold`)
  - Teks Keterangan / Sub-baris: `12.sp` (minimum `11.sp` untuk label uppercase).

### 2.4 Bentuk & Sudut (`Shape.kt`)
- **Hero Card & Modal Bottom Sheet:** `RoundedCornerShape(32.dp)`
- **Kartu Dompet & Kartu Seksi:** `RoundedCornerShape(28.dp)`
- **Kontainer Grup Input di Dalam Form:** `RoundedCornerShape(24.dp)`
- **Field Input & Tombol Keypad Kalkulator:** `RoundedCornerShape(16.dp)`
- **Tombol Utama, Chip Filter, Navigasi Pill, Tombol Ikon:** `CircleShape` (`RoundedCornerShape(50)`)
- **Ukuran Sentuh Minimum:** `44.dp × 44.dp` (`48.dp` standar Android).

---

## 3. Arsitektur Teknis & Integrasi Supabase

### 3.1 Rekomendasi Tech Stack Android
- **Bahasa & UI:** Kotlin 2.x + Jetpack Compose (Material 3 dikustomisasi ke token DompetKu)
- **Arsitektur:** MVVM (`ViewModel` + `StateFlow` + Repository Pattern)
- **Dependency Injection:** Hilt atau Koin
- **Supabase SDK Resmi (`supabase-kt`):**
  - `io.github.jan-tennert.supabase:auth-kt` (Autentikasi Email & Password)
  - `io.github.jan-tennert.supabase:postgrest-kt` (Query tabel & pemanggilan RPC)
  - `io.ktor:ktor-client-android` (HTTP engine)
  - `org.jetbrains.kotlinx:kotlinx-serialization-json`
- **Penyimpanan Lokal:** Jetpack DataStore Preferences (menyimpan `login_timestamp` untuk aturan sesi 6 jam, status sensor saldo `balanceVisible`, serta cache ringkasan untuk Home Screen Widget).
- **Home Screen Widget:** `androidx.glance:glance-appwidget` + `WorkManager` (sinkronisasi berkala).

### 3.2 Konfigurasi Kredensial
Menggunakan proyek Supabase yang sama dengan versi Web (simpan di `local.properties` → `BuildConfig`):
- `SUPABASE_URL` = nilai `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_ANON_KEY` = nilai `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3.3 Struktur Tabel Database (Sudah Ada di Supabase — Jangan Diubah)

#### 1. Tabel `profiles`
- `id` (`UUID`, PK, `auth.users.id`)
- `full_name` (`TEXT`)
- `avatar_url` (`TEXT?`)
- `currency` (`TEXT`, default `'IDR'`)

#### 2. Tabel `wallets`
- `id` (`UUID`, PK)
- `user_id` (`UUID`, FK → `profiles.id`)
- `name` (`TEXT`)
- `type` (`TEXT`: `'bank' | 'e_wallet' | 'cash' | 'investment'`)
- `balance` (`NUMERIC(15,2)`)
- `color` (`TEXT`, hex seperti `'#0060af'`)
- `icon` (`TEXT`, slug seperti `'landmark'`, `'smartphone'`, `'banknote'`, `'trending-up'`)
- `is_active` (`BOOLEAN`, default `true` — selalu filter `.eq("is_active", true)` untuk daftar dompet aktif)

#### 3. Tabel `categories`
- `id` (`UUID`, PK)
- `user_id` (`UUID?` — `NULL` adalah kategori bawaan sistem, terisi `user.id` untuk kategori buatan user; query dengan `.or("user_id.is.null,user_id.eq.$userId")`)
- `name` (`TEXT`)
- `type` (`TEXT`: `'income' | 'expense' | 'both'`)
- `icon` (`TEXT` — menyimpan karakter **Emoji** pilihan user seperti `'☕'`, `'🍜'`, atau slug bawaan lama seperti `'utensils'`)
- `color` (`TEXT`, hex)
- `is_default` (`BOOLEAN`)

#### 4. Tabel `transactions`
- `id` (`UUID`, PK)
- `user_id` (`UUID`)
- `wallet_id` (`UUID`, FK `ON DELETE RESTRICT` → `wallets.id`)
- `category_id` (`UUID`, FK `ON DELETE RESTRICT` → `categories.id`)
- `type` (`TEXT`: `'income' | 'expense'`)
- `amount` (`NUMERIC(15,2)`, `> 0`)
- `note` (`TEXT?`)
- `transaction_date` (`TIMESTAMPTZ`, ISO-8601)
- `status` (`TEXT`: `'completed' | 'pending' | 'cancelled'`, gunakan `'completed'`)

> **PERINGATAN KRITIS DATABASE TRIGGER:**  
> Database PostgreSQL memiliki trigger aktif `on_transaction_change` (`update_wallet_balance()`).  
> Setiap kali aplikasi Android melakukan **`INSERT`**, **`UPDATE`**, atau **`DELETE`** pada tabel `transactions`, **saldo pada tabel `wallets` akan bertambah/berkurang secara otomatis di sisi server!**  
> Aplikasi Android **DILARANG** mengubah `wallets.balance` secara manual saat mencatat, mengedit, atau menghapus transaksi agar saldo tidak terhitung dua kali (*double-counting*).

### 3.4 Fungsi RPC Supabase (Wajib Dipanggil untuk Transfer & Koreksi/Reset)

1. **Transfer Antar Dompet — `rpc("perform_wallet_transfer", params)`:**
   ```json
   {
     "p_source_wallet_id": "uuid",
     "p_dest_wallet_id": "uuid",
     "p_amount": 250000,
     "p_admin_fee": 2500,
     "p_note": "Top up",
     "p_transaction_date": "2026-12-22T14:00:00Z"
   }
   ```
   *(Secara atomik membuat transaksi keluar, transaksi masuk dengan kategori `"Transfer Antar Dompet"`, dan transaksi `"Biaya Layanan & Admin"` bila `p_admin_fee > 0`).*

2. **Koreksi Saldo & Reset Saldo — `rpc("adjust_wallet_balance", params)`:**
   ```json
   {
     "p_wallet_id": "uuid",
     "p_actual_balance": 0,
     "p_note": "Reset saldo BCA ke Rp 0",
     "p_transaction_date": "2026-12-22T14:00:00Z"
   }
   ```
   - Untuk **Koreksi Saldo**: isi `p_actual_balance` dengan saldo riil yang diinput pengguna.
   - Untuk **Reset Saldo**: isi `p_actual_balance = 0` dan `p_note` **wajib** diawali `"Reset saldo <NamaDompet>"` (contoh: `"Reset saldo BCA ke Rp 0"` atau `"Reset saldo BCA: Tutup buku"`).

---

## 4. Aturan Bisnis & Logika Keuangan (Wajib Konsisten dengan Web)

### 4.1 Pengecualian Transaksi Non-Operasional (`isNonOperationalTransaction`)
Sebuah transaksi dianggap **Non-Operasional** apabila memenuhi salah satu syarat berikut:
1. **Transfer Antar Dompet (`isTransferTransaction`):**
   - `category.name == "Transfer Antar Dompet"`, ATAU
   - `note` (lowercase) diawali `"transfer ke"`, `"transfer dari"`, `"transfer keluar"`, atau `"transfer masuk"`.
2. **Penyesuaian & Reset Saldo (`isBalanceAdjustmentTransaction`):**
   - `category.name == "Penyesuaian Saldo"`, ATAU
   - `note` (lowercase) diawali `"koreksi saldo"`, `"penyesuaian saldo"`, atau `"reset saldo"`.
   - *(Sub-tipe `isBalanceResetTransaction`: `category.name == "Penyesuaian Saldo"` DAN `note` diawali `"reset saldo"`).*

**Aturan Mutlak:** Semua transaksi Non-Operasional **TIDAK BOLEH DIHITUNG** ke dalam:
- Kartu **Pemasukan** & **Pengeluaran** bulanan
- Kartu **Arus Kas (Cashflow)** & **Rasio Tabungan**
- Persentase kenaikan/penurunan dibanding bulan lalu
- Donut Chart & Progress Bar **Pengeluaran / Pendapatan per Kategori**
- Grafik Batang **Arus Kas Tahun Ini**
- **Subtotal Harian** pada halaman Riwayat Transaksi

*(Catatan: Biaya admin transfer dengan kategori `"Biaya Layanan & Admin"` adalah biaya nyata ke pihak ketiga/bank, sehingga tetap dihitung sebagai Pengeluaran operasional).*

### 4.2 Format Mata Uang Rupiah
- Format: `Rp 1.250.000` (pemisah ribuan titik `.`, tanpa `,00` di belakang untuk angka bulat).
- Saat fitur **Sembunyikan Saldo** (ikon mata) aktif, semua nominal saldo, pemasukan, pengeluaran, arus kas, dan nominal per kategori ditampilkan sebagai `Rp ••••••`.

### 4.3 Batas Waktu Login 6 Jam (Session Timeout)
- Saat berhasil Login atau Register, simpan `loginTimestamp = System.currentTimeMillis()` di DataStore.
- Setiap aplikasi kembali aktif ke layar (`Lifecycle.Event.ON_RESUME`) dan melalui pengecekan berkala tiap 60 detik:
  - Hitung `elapsed = System.currentTimeMillis() - loginTimestamp` (atau bandingkan dengan `user.lastSignInAt`).
  - Jika `elapsed > 6 * 60 * 60 * 1000` (6 jam): jalankan `supabase.auth.signOut()`, hapus timestamp, arahkan ke layar Login, dan tampilkan banner kuning:  
    **"Sesi kamu sudah berakhir (batas 6 jam) — Demi keamanan catatan keuanganmu, silakan masuk kembali."**

### 4.4 Progress Bar & Alert Tindakan Krusial
1. **Progress Bar Wajib:** Setiap proses *fetch* data, simpan form, filter bulan, atau hapus data wajib menampilkan `LinearProgressIndicator` tipis (`4.dp`, warna `Ink` `#111413`, track `NeutralSoft`, tanpa gradasi) di bagian atas layar atau di bagian paling atas modal/dialog.
2. **Dialog Konfirmasi Krusial (`ConfirmDialog`):** Wajib muncul sebelum mengeksekusi 7 tindakan berikut:
   - Keluar akun (*Logout*)
   - Menghapus satu catatan transaksi
   - Menghapus / menonaktifkan dompet
   - Mereset saldo dompet ke `Rp 0`
   - Mencatat pengeluaran yang melebihi saldo tersedia pada dompet (*Peringatan Saldo Defisit*)
   - Mencatat transaksi atau transfer dengan nominal besar (`≥ Rp 10.000.000`)
   - Melakukan koreksi saldo dengan selisih besar (`|selisih| ≥ Rp 5.000.000`)

### 4.5 Aturan Penghapusan Dompet (Safe Delete / Archive Fallback)
Karena `transactions.wallet_id` memakai `ON DELETE RESTRICT`:
- Saat pengguna mengonfirmasi **Hapus dompet**:
  1. Coba jalankan `DELETE FROM wallets WHERE id = walletId`.
  2. Jika gagal karena dompet sudah memiliki riwayat transaksi, otomatis jalankan `UPDATE wallets SET is_active = false WHERE id = walletId`.
  3. Tampilkan notifikasi toast bahwa dompet telah dihapus/dinonaktifkan sementara riwayat lama tetap aman.

### 4.6 Pemetaan Ikon Emoji Kategori
- Jika kolom `category.icon` berisi karakter non-ASCII (emoji pilihan user seperti `"☕"`, `"🎮"`), tampilkan emoji tersebut secara langsung.
- Jika kolom `category.icon` berisi slug teks lama (seperti `"tag"`, `"utensils"`), cocokkan `category.name` (case-insensitive):
  - `kopi|cafe|kafe` → ☕
  - `makan|minum|food|kuliner|resto` → 🍜
  - `belanja|mart|shop` → 🛍️
  - `transport|bensin|ojek|bbm` → 🚌
  - `parkir` → 🅿️
  - `tagihan|utilitas|listrik|air|internet|pulsa` → 🧾
  - `hiburan|film|game|musik` → 🎬
  - `kesehatan|obat|dokter` → 💊
  - `rumah|kebutuhan` → 🏠
  - `pendidikan|kursus|sekolah` → 📚
  - `gaji|salary|freelance` → 💼
  - `bonus|hadiah` → 🎁
  - `investasi|saham|reksa` → 📈
  - `transfer` → 🔁
  - `penyesuaian|koreksi|reset` → ⚖️
  - `biaya layanan|admin` → 🧮
  - Fallback terakhir: huruf pertama nama kategori kapital.

---

## 5. Spesifikasi Layar & Navigasi

### 5.1 Struktur Navigasi Utama
- **Top Bar Bersih (`bg-canvas`):**
  - **Kiri:** Logo bulat hitam (`Ink` `36.dp`) berisi huruf **`D`** berwarna `Lime` + teks **DompetKu** (`ExtraBold`).
  - **Kanan:**
    - Tombol bulat **Kalkulator** (`40.dp`, putih, border `Line`).
    - Tombol bulat **Menu Hamburger / Profil** (`40.dp`, putih, border `Line`) yang membuka Drawer/Sheet navigasi berisi:
      - Tombol besar **`+ Catat Transaksi`** (`Lime`, tinggi `56.dp`, `CircleShape`) — **membuka Popup Bottom Sheet Catat Transaksi** (bukan pindah halaman).
      - Menu **`Dashboard`**
      - Menu **`Riwayat`**
      - Menu **`Kalkulator`**
      - Tombol **`Keluar Akun`** (`LossSoft` dengan teks `Loss`) di bagian bawah.

---

### 5.2 Layar Autentikasi (Login & Register)

#### A. Layar Login
- Judul: **"Selamat datang kembali"** + subjudul *"Masuk ke akun DompetKu untuk melanjutkan catatanmu."*
- Banner kuning opsional bila sesi 6 jam habis.
- Banner merah `LossSoft` bila email/kata sandi salah.
- Input **Email** & **Kata sandi** (dilengkapi tombol mata tampilkan/sembunyikan sandi).
- Tombol utama **`Masuk sekarang`** (`Lime`, teks `Ink`, `CircleShape`, tinggi `48.dp`).
- Tautan ke halaman Daftar: *"Belum punya akun? **Daftar gratis**"*.

#### B. Layar Register (Daftar Akun)
- Judul: **"Buat akun baru"**.
- Input:
  1. **Nama panggilan / lengkap** (min. 2 karakter)
  2. **Email** (validasi format email)
  3. **Kata sandi** (min. 8 karakter, wajib mengandung angka & simbol) + **Bar Indikator Kekuatan Sandi 4 Tingkat** (*Lemah*, *Cukup*, *Kuat*, *Sangat kuat*)
  4. **Ulangi kata sandi** (harus cocok)
- Tombol utama **`Daftar & mulai catat`** (`Ink`, teks putih, `CircleShape`).

---

### 5.3 Layar Utama: Dashboard

Urutan komponen dari atas ke bawah dalam `LazyColumn` berlatar `Canvas` (`#FAF8F4`):

1. **Header Sapaan & Pemilih Bulan:**
   - Baris tanggal hari ini dalam Bahasa Indonesia (contoh: *Selasa, 22 Desember 2026*).
   - Sapaan **`Halo, <NamaDepan>`** (`32.sp`, `ExtraBold`).
   - Baris aksi:
     - **Pill Pemilih Bulan (`< Desember 2026 ▾ >`):** Tombol `<` dan `>` menggeser bulan `-1` / `+1`, sedangkan klik pada nama bulan membuka **Popup Kalender Bulan (`MonthPicker`)**.
     - Tombol **`+ Catat`** (`Lime`, `CircleShape`) → membuka Bottom Sheet Catat Transaksi.

2. **Kartu Hero 1 — Total Saldo (`Ink` `#111413`, sudut `32.dp`):**
   - Label *"Total saldo kamu"* + *"dari X dompet aktif"* + tombol bulat ikon **Mata** (sensor saldo).
   - Angka **Total Saldo Terkonsolidasi** berukuran besar (`40.sp`, putih).
   - 2 Sub-kartu berdampingan (`bg-white/10`, sudut `24.dp`):
     - **Pemasukan** (ikon panah masuk dalam lingkaran `Lime`, nominal bulan terpilih, info `▲/▼ X% dari bulan lalu`).
     - **Pengeluaran** (ikon panah keluar dalam lingkaran `Loss`, nominal bulan terpilih, info `▲/▼ X% dari bulan lalu`).

3. **Kartu Hero 2 — Arus Kas Periode Terpilih (`Lime` `#B6F36A`, sudut `32.dp`):**
   - Label *"Arus kas · <Bulan Tahun>"*.
   - Angka selisih bersih (`+Rp ...` atau `-Rp ...`) berwarna `Ink`.
   - Pesan kontekstual santai (*"Pemasukan masih lebih besar dari pengeluaran 👍"* atau *"Pengeluaran lebih besar dari pemasukan, yuk dikurangi"*).
   - Bar progres **Rasio Tabungan (`X%`)** berwarna `Ink` di atas track `Ink/10`, dengan keterangan *"Target sehat: minimal 20% dari pemasukan"*.

4. **Seksi "Dompet saya":**
   - Header dengan tombol **`Transfer`** (muncul bila dompet `≥ 2`) dan tombol **`+ Tambah`** (`Ink`).
   - Jika kosong: tampilkan `EmptyState` (emoji 👛 + tombol *Tambah dompet pertama*).
   - Daftar Kartu Dompet (warna latar solid sesuai `wallet.color`, teks mengikuti `readableContentColor`, sudut `28.dp`, tinggi min `170.dp`):
     - Kiri atas: Ikon jenis dompet dalam lingkaran transparan `white/18%`, nama dompet, label jenis (*Bank / E-Wallet / Tunai / Investasi*).
     - Kanan atas: Tombol titik tiga (`•••`) yang membuka menu aksi:
       1. **Edit dompet**
       2. **Transfer saldo** (bila dompet `≥ 2`)
       3. **Koreksi saldo**
       4. **Reset saldo** (nonaktif bila saldo sudah `Rp 0`)
       5. **Hapus dompet** (teks merah `Loss`)
     - Bawah: Label *"Saldo"* dan nominal saldo dompet.

5. **Seksi Ringkasan Kategori Bulanan (Pengeluaran & Pendapatan):**
   - Terdiri dari 2 Kartu putih (`32.dp`, border `Line`): kartu **Pengeluaran** dan kartu **Pendapatan** pada bulan terpilih.
   - Header tiap kartu: Judul + tombol kotak bulat hitam (`>`) yang membuka layar **Riwayat** terfilter otomatis pada tipe & bulan tersebut.
   - **Bagian Atas Kartu:**
     - **Kiri:** **Donut Chart** warna solid (lubang tengah berwarna `#FAF8F4`, cincin dasar `#F0EEE8` saat kosong).
     - **Kanan:** **5 Slot Legenda Kategori Terbesar** (kotak warna `14.dp`, nama kategori, persentase `XX.XX%`). Jika kategori aktif kurang dari 5, sisa slot tetap ditampilkan rapi sebagai `----   0.00%` berwarna `Subtle`.
   - **Bagian Bawah Kartu:**
     - Daftar kategori lengkap dengan kotak ikon emoji (`44.dp`, latar warna kategori opasitas `10%`), nama kategori di kiri, nominal Rupiah di kanan, **Progress Bar solid** sesuai warna kategori, dan persentase di kanan bawah.
     - Jika lebih dari 4 kategori, tampilkan tombol ekspansi **"Lihat semua (X kategori)"** / **"Sembunyikan"**.

6. **Seksi Grafik "Arus kas tahun ini":**
   - Kartu putih (`32.dp`) berisi judul + switcher chip **`Per bulan`** (Jan–Des) dan **`Kuartal`** (Q1–Q4) dalam satuan jutaan Rupiah.
   - Grafik batang berpasangan: batang **Pemasukan** berwarna `Ink` (`#111413`) dan batang **Pengeluaran** berwarna `Loss` (`#D9442F`), sudut atas membulat `8.dp`, tanpa gradasi.

7. **Seksi "Transaksi terakhir":**
   - Header + filter chip **`Semua`**, **`Masuk`**, **`Keluar`**.
   - Kartu putih berisi maks. 7 transaksi terbaru:
     - Lingkaran emoji kategori (`44.dp`, warna `GainSoft` / `LossSoft` / `MoveSoft` / `NeutralSoft`).
     - Judul catatan (atau nama kategori bila catatan kosong) + sub-baris `<Kategori/Label> · <Nama Dompet> · <Tanggal singkat>`.
     - Nominal (`+Rp ...` warna `Gain`, `-Rp ...` warna `Ink`, `Move` untuk transfer, `Muted` untuk koreksi/reset).
     - **Tombol Aksi Langsung di Tiap Baris:** ikon **`✏️ Edit`** (khusus transaksi operasional) dan ikon **`🗑️ Hapus`** (untuk menghapus transaksi tersebut setelah konfirmasi).
   - Footer kartu: tombol penuh **`Lihat semua riwayat →`** menuju layar Riwayat.

---

### 5.4 Layar Riwayat Transaksi

1. **Header:** Subjudul bulan terpilih + judul **`Riwayat`** + tombol `Transfer` & `+ Catat`.
2. **3 Kartu Ringkasan Bulan Terpilih:**
   - **Pemasukan** (putih, angka `+Rp ...` hijau `Gain`)
   - **Pengeluaran** (putih, angka `-Rp ...` merah `Loss`)
   - **Arus kas** (latar `Lime`, angka selisih bersih hitam `Ink`)
3. **Baris Pencarian & Filter:**
   - Kolom pencarian bulat (`CircleShape`): mencari teks pada `note` **sekaligus** nama `kategori`.
   - Baris chip horizontal: **`Semua`**, **`Pemasukan`**, **`Pengeluaran`**, serta tombol **`Reset`** (`LossSoft`) yang muncul otomatis bila ada filter aktif.
   - Pemilih Bulan (**`MonthPicker`**), dropdown **Semua dompet**, dan dropdown **Semua kategori**.
4. **Daftar Transaksi Harian:**
   - Dikelompokkan berdasarkan tanggal lokal (contoh: *Hari Ini*, *Kemarin*, atau *Kamis, 17 Des 2026*) dengan **Subtotal harian** di sebelah kanan header grup (mengecualikan transaksi non-operasional).
   - Setiap baris menampilkan lingkaran emoji, catatan, `<Kategori> · <Dompet> · <Jam HH:mm>`, nominal, serta tombol langsung **`✏️ Edit`** dan **`🗑️ Hapus`**.
   - Paginasi per 10 transaksi di bagian bawah.

---

## 6. Spesifikasi Seluruh Popup / Modal Bottom Sheet

Seluruh aksi input dan alat bantu menggunakan **Modal Bottom Sheet** berlatar `Canvas` (`#FAF8F4`) dengan handle geser di atas, `ProgressBar` tipis saat loading, header putih, dan tombol aksi utama *sticky* di bagian bawah:

### 6.1 Popup Catat & Edit Transaksi
- Dipakai untuk mencatat transaksi baru maupun mengedit transaksi operasional yang sudah ada.
- **Isi Form:**
  1. Segmented Pill: **Pengeluaran** (aktif: latar `Loss` teks putih) vs **Pemasukan** (aktif: latar `Gain` teks putih).
  2. Kartu Nominal: Info saldo dompet terpilih di kanan atas, input besar **`Rp 0`**, banner kuning peringatan defisit *real-time* bila pengeluaran > saldo tersedia, serta chip cepat **`+20rb`**, **`+50rb`**, **`+100rb`**, **`+500rb`**, dan **`Reset`**.
  3. Pemilih Dompet Horizontal (`LazyRow` kartu mini dompet + tombol `+ Dompet baru`).
  4. Pemilih Kategori (`FlowRow` chip beremoji tanpa teks terpotong + tombol `+ Kategori baru`).
  5. Kartu Catatan opsional & Pemilih Tanggal + Waktu (default: waktu sekarang).
  6. Footer Sticky: Tombol `Batal` + Tombol `Lime` **`Simpan transaksi`** / **`Simpan perubahan`**.

### 6.2 Popup Tambah & Edit Dompet
- **Pratinjau Kartu Live:** Menampilkan bentuk kartu dompet berwarna solid secara langsung saat pengguna mengetik nama, saldo awal, jenis, atau mengganti warna.
- **Chip Pilih Cepat:** `BCA`, `Mandiri`, `BRI`, `BNI`, `Jago`, `GoPay`, `OVO`, `DANA`, `ShopeePay`, `Tunai` (otomatis mengisi nama, jenis akun, dan warna khasnya).
- **Input:** Nama dompet, Saldo awal (disembunyikan saat mode *Edit dompet*), 4 kartu Jenis Akun (*Bank, E-Wallet, Tunai, Investasi*), dan 9 lingkaran palet warna kartu.

### 6.3 Popup Tambah Kategori (dengan Pemilih Ikon)
- **Pratinjau Chip Live** di bagian atas.
- Input **Nama kategori** + Segmented Pill Tipe (**`Keluar`**, **`Masuk`**, **`Keduanya`**).
- **Grid Pilih Ikon (28 Preset Emoji, 7 kolom × 4 baris):**
  `🍜`, `☕`, `🍔`, `🧋`, `🛍️`, `🛒`, `👕`, `🎁`, `🚌`, `⛽`, `🅿️`, `✈️`, `🧾`, `⚡`, `📱`, `🏠`, `🎬`, `🎮`, `💊`, `🏋️`, `📚`, `🐾`, `💼`, `💰`, `📈`, `🏦`, `🤝`, `🏷️`.
  *(Menyarankan emoji otomatis dari nama kategori sampai pengguna mengklik salah satu ikon secara manual).*
- 10 pilihan warna label kategori.

### 6.4 Popup Transfer Antar Dompet
- Dropdown **Dari dompet** (menampilkan sisa saldo) + tombol **`⇄ Tukar posisi`** + dropdown **Ke dompet** (otomatis mengecualikan dompet asal).
- Input **Nominal transfer** + tombol **`Kirim semua`** (`saldoAsal - biayaAdmin`) + chip cepat `+50rb`, `+100rb`, `+250rb`, `+500rb`.
- Preset **Biaya admin bank**: chip `Gratis`, `BI-FAST (2.500)`, `Online (6.500)`, atau ketik nominal biaya admin manual.
- Input catatan opsional + **Kartu Ringkasan Hitam (`Ink`)** yang memperlihatkan alur `<Dompet Asal> → <Dompet Tujuan>` dan total saldo yang dipotong.

### 6.5 Popup Koreksi Saldo & Popup Reset Saldo
- **Koreksi Saldo:** Menampilkan saldo tercatat saat ini, input saldo aktual sebenarnya, kotak indikator **Selisih penyesuaian** (`+Rp ...` / `-Rp ...`), dan catatan opsional.
- **Reset Saldo:** Daftar pilihan dompet, kotak pratinjau `Saldo saat ini → Rp 0`, catatan opsional, dan tombol merah **`Reset ke Rp 0`** yang memicu `ConfirmDialog`.

### 6.6 Popup Kalkulator Mandiri
- Dapat dibuka kapan saja dari ikon Kalkulator di Top Bar.
- **Layar Hitam (`Ink`, sudut `24.dp`):**
  - Kiri atas: tombol pill **`Salin`** (menyalin hasil ke clipboard HP → berubah jadi **`✓ Tersalin`** berwarna `Lime`).
  - Kanan atas: baris ekspresi perhitungan (contoh: `150.000 + 25.000 × 2`).
  - Bawah: angka utama berformat ribuan Indonesia + baris pratinjau hasil langsung berwarna `Lime` (`= 200.000`) sebelum tombol `=` ditekan.
- **Riwayat Hitung:** Menampilkan maks. 3 perhitungan terakhir yang bisa diketuk untuk digunakan kembali + tombol *Bersihkan*.
- **Keypad 4×5:**
  - Baris 1: `C` (`LossSoft`), `⌫`, `%` (mendukung persen diskon/pajak `A - B%`), `÷`
  - Baris 2: `7`, `8`, `9`, `×`
  - Baris 3: `4`, `5`, `6`, `−`
  - Baris 4: `1`, `2`, `3`, `+`
  - Baris 5: **`000`** (tombol cepat ribuan Rupiah), `0`, `,`, **`=`** (`Lime`).

### 6.7 Popup Kalender Pemilih Bulan (`MonthPicker`)
- Header navigasi tahun: **`< 2026 >`**.
- Grid `3×4` bulan singkat (`Jan` s/d `Des`):
  - Bulan terpilih: latar `Ink` teks putih.
  - Bulan berjalan hari ini: latar `LimeSoft` dengan titik indikator kecil.
- Footer: tombol `Tutup` dan tombol pintas **`Bulan ini`** (`Lime`).

---

## 7. Fitur Eksklusif Android: Home Screen Widget (Jetpack Glance)

Agar selaras dengan desain aplikasi utama, sediakan **App Widget (`DompetKuWidget`)** berukuran `4×2` sel:
- **Gaya Visual:** Kotak sudut membulat `28.dp` berwarna `Ink` (`#111413`) tanpa gradasi.
- **Konten Widget:**
  - Kiri atas: Logo bulat kecil `D` (`Lime`) + teks `DompetKu` + tombol ikon Refresh (`🔄`).
  - Tengah: *Total Saldo* (`putih`, tebal) dan *Pengeluaran Bulan Ini* (`Loss` / teks sekunder).
  - Kanan / Bawah: Tombol pill **`+ Catat`** berwarna `Lime` dengan teks `Ink`.
- **Interaksi:**
  - Ketuk area saldo → membuka `MainActivity` ke layar Dashboard.
  - Ketuk tombol **`+ Catat`** → mengirim Intent / Deep Link (`dompetku://catat?type=expense`) yang membuka `MainActivity` dan **langsung mengangkat Bottom Sheet Catat Transaksi**.

---

## 8. Roadmap Implementasi Android (Urutan Pengerjaan)

1. **Milestone 1 — Fondasi & Design System:** Setup project Kotlin + Compose, font *Plus Jakarta Sans* & *Inter*, `Color.kt`, `Theme.kt`, komponen dasar (`DompetKuButton`, `Chip`, `ConfirmDialog`, `ProgressBar`), serta konfigurasi `SupabaseClient`.
2. **Milestone 2 — Auth & Sesi 6 Jam:** Layar Login, Register, DataStore `login_timestamp`, dan penjaga sesi otomatis 6 jam.
3. **Milestone 3 — Dashboard & Manajemen Dompet:** Hero Saldo & Arus Kas, sensor saldo, daftar kartu dompet warna dinamis, serta Bottom Sheet *Tambah/Edit Dompet*, *Transfer*, *Koreksi*, *Reset*, dan *Hapus Dompet*.
4. **Milestone 4 — Pencatatan, Kategori & Analitik Visual:** Bottom Sheet *Catat/Edit Transaksi*, *Tambah Kategori + 28 Ikon Emoji*, Canvas *Donut Chart Kategori Bulanan*, dan *Bar Chart Tahunan*.
5. **Milestone 5 — Riwayat, Filter, MonthPicker & Kalkulator:** Layar Riwayat dengan pencarian, filter lengkap, grup harian, paginasi, `MonthPicker`, dan `CalculatorSheet`.
6. **Milestone 6 — Home Screen Widget:** Implementasi `GlanceAppWidget` + Deep Link `+ Catat`.
