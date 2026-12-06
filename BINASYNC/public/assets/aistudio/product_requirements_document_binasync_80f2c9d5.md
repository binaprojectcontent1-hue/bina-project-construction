# Product Requirements Document (PRD)

**Nama Produk:** BinaSync — Construction Content Pipeline & Production Tracker  
**Platform:** Web Application (Mobile-First Responsive SPA)  
**Tech Stack:** React (Vite), Tailwind CSS, Lucide Icons, Supabase (Auth, PostgreSQL, Realtime)  
**Versi Dokumen:** 2.0  

---

## 1. Ringkasan Eksekutif & Visi Produk

**BinaSync** adalah aplikasi web internal yang dirancang khusus untuk menyinkronkan alur produksi konten visual pada perusahaan kontraktor dan pembangunan rumah. Aplikasi ini menjembatani komunikasi dan serah terima kerja antara **Videographer** (tim dokumentasi lapangan), **Video Editor** (tim pasca-produksi), dan **Manager** (tim pemeriksaan kualitas dan penjadwalan).

### 1.1. Latar Belakang Masalah
1. **Fragmentasi Tautan File:** Tautan folder *raw footage* dan hasil editan sering tertumpuk di dalam grup obrolan, menyulitkan pencarian ulang.
2. **Kurangnya Visibilitas Progres per Proyek Rumah:** Manajemen kesulitan memantau sudah sejauh mana dokumentasi konten untuk masing-masing proyek rumah yang sedang dibangun.
3. **Revisi Tidak Terstruktur:** Catatan asistensi dari Manager sering diberikan melalui pesan teks terpisah tanpa penanda waktu (*timestamp*) yang jelas maupun daftar periksa (*checklist*) penyelesaian bagi Editor.

### 1.2. Target & Indikator Keberhasilan (KPI)
* **Zero Lost Links:** $100\%$ tautan *raw footage* dan *draft* editan terdokumentasi di dalam kartu konten masing-masing proyek rumah.
* **Efisiensi Siklus Revisi:** Mengurangi miskomunikasi revisi video melalui sistem komentar *hybrid* (mendukung *timestamp* `MM:SS` maupun catatan umum) dengan status penyelesaian *real-time*.
* **Aksesibilitas Lapangan:** Antarmuka *mobile-first* yang ringan, kontras tinggi di bawah sinar matahari lokasi proyek, dan sesi login persisten yang tidak mengharuskan pengguna berulang kali memasukkan kredensial.

---

## 2. Panduan Desain Visual & Design System

Desain antarmuka **BinaSync** mengadaptasi estetika arsitektural modern seperti **binaproject.id** yang mengutamakan ruang kosong (*whitespace*), struktur grid yang rapi, kedalaman permukaan yang halus (*soft elevation*), dan keterbacaan tinggi.

### 2.1. Tipografi (Strict Inter & Max SemiBold)
* **Font Family:** `Inter` (`sans-serif`) untuk seluruh elemen antarmuka (judul, teks isi, label tombol, angka, dan tabel).
* **Pembatasan Ketebalan Huruf (Font Weight Cap):**
  * **Regular (`400`):** Digunakan untuk teks deskripsi, isi komentar revisi, dan informasi sekunder.
  * **Medium (`500`):** Digunakan untuk label navigasi, atribut metadata (tanggal kunjungan, nama PIC), dan *input field*.
  * **SemiBold (`600` - batas maksimal):** Digunakan untuk judul halaman, nama proyek rumah, judul konten, dan penekanan tombol utama.
  * **Larangan Ketebalan:** Ketebalan *Bold (`700`)*, *ExtraBold (`800`)*, dan *Black (`900`)* **tidak digunakan** di seluruh sistem agar tampilan tetap elegan, bersih, dan terukur. Hierarki visual dibangun melalui kontras warna dan ukuran huruf, bukan ketebalan ekstrem.

| Elemen Tipografi | Ukuran (Mobile $\rightarrow$ Desktop) | Font Weight | Line Height | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title (H1)** | `20px` $\rightarrow$ `24px` | SemiBold (`600`) | `1.3` | `-0.02em` |
| **Section / Card Title (H2)** | `16px` $\rightarrow$ `18px` | SemiBold (`600`) | `1.4` | `-0.015em` |
| **Content Item Title (H3)** | `15px` $\rightarrow$ `16px` | SemiBold (`600`) | `1.4` | `-0.01em` |
| **Body / Feedback Text** | `14px` $\rightarrow$ `14px` | Regular (`400`) | `1.5` | `0em` |
| **Metadata & Action Labels** | `12px` $\rightarrow$ `13px` | Medium (`500`) | `1.4` | `+0.01em` |
| **Timestamp / Micro Tag** | `11px` $\rightarrow$ `12px` | SemiBold (`600`) | `1.2` | `+0.02em` |

### 2.2. Arsitektur Kartu Tanpa Garis Tepi (Borderless / Strokeless Cards)
* **Zero Card Outlines:** Seluruh kartu proyek rumah, kartu item konten, dan kartu aset **tidak menggunakan garis tepi (`border: none` / `border-0`)**.
* **Pemisahan Visual via Kontras Permukaan & Bayangan Halus:**
  * Latar belakang halaman (*Canvas*) menggunakan warna abu-abu arsitektural terang (`#F3F5F8`), sedangkan permukaan kartu menggunakan warna putih murni (`#FFFFFF`).
  * Kedalaman kartu diciptakan menggunakan *multi-layered ambient shadow* yang lembut:
    * **Default Card Shadow:** `0 4px 20px -2px rgba(15, 23, 42, 0.05), 0 2px 6px -1px rgba(15, 23, 42, 0.03)`
    * **Hover / Active Card Shadow:** `0 10px 25px -4px rgba(15, 23, 42, 0.08), 0 4px 10px -2px rgba(15, 23, 42, 0.04)`
* **Sudut Kartu (Border Radius):** Menggunakan sudut melengkung halus yang konsisten (`12px` atau `rounded-xl` untuk kartu utama, dan `8px` atau `rounded-lg` untuk elemen di dalam kartu).

### 2.3. Palet Warna (Terinspirasi *binaproject.id*)
| Peran Warna | Kode Hex | Penggunaan dalam Antarmuka |
| :--- | :--- | :--- |
| **Canvas Background** | `#F3F5F8` | Latar belakang utama halaman agar kartu putih tanpa *border* langsung terlihat menonjol. |
| **Surface / Card** | `#FFFFFF` | Permukaan kartu proyek, kartu konten, *bottom sheet*, dan *drawer*. |
| **Secondary Surface** | `#F8FAFC` | Kotak *input form*, area daftar komentar di dalam kartu, dan latar *bar* progres kosong. |
| **Primary Text** | `#0F172A` | Teks judul dan informasi utama (kontras tinggi, nyaman dibaca di luar ruangan). |
| **Secondary Text** | `#475569` | Teks tanggal kunjungan, nama PIC, dan informasi pendukung. |
| **Muted Text** | `#94A3B8` | *Placeholder* input dan label non-aktif. |
| **Brand Accent (Primary)** | `#0284C7` | Warna utama tombol aksi, penanda tab aktif, dan indikator progres berjalan. |
| **Review / Revision Accent** | `#D97706` | Penanda status *Asistensi* dan *Revisi* yang membutuhkan perhatian segera. |
| **Success / Published Accent** | `#0D9488` | Penanda status *Ready to Post*, *Published*, serta tombol kirim WhatsApp. |

### 2.4. Kebijakan Ikonografi & Tanpa Emoji
* **Zero Emoji Policy:** Antarmuka aplikasi tidak menggunakan karakter emoji sama sekali untuk menjaga kesan profesional dan bersih.
* **Vector Icons:** Seluruh indikator visual menggunakan ikon vektor dari pustaka `lucide-react` dengan ketebalan garis konsisten (`strokeWidth={1.75}`).

---

## 3. Peran Pengguna (User Roles) & Matriks Hak Akses

Sistem hanya digunakan oleh 3 peran internal tanpa akses pihak eksternal/klien:

| Fitur / Aksi | Videographer | Video Editor | Manager |
| :--- | :---: | :---: | :---: |
| Login dengan Sesi Persisten (*Auto-Login*) | Ya | Ya | Ya |
| Membuat / Mengedit / Mengarsipkan Proyek Rumah | Tidak | Tidak | **Ya** |
| Menambah Item Konten & Mengatur Tanggal Kunjungan | **Ya** | Tidak | **Ya** |
| Mengisi / Memperbarui Link Folder *Raw Footage* | **Ya** | Tidak | **Ya** |
| Mengisi / Memperbarui Link Video *Hasil Edit* | Tidak | **Ya** | **Ya** |
| Mengubah Status Pipeline (Stage $1 \rightarrow 6$) | Stage $1 \rightarrow 2$ | Stage $2 \rightarrow 3, 5$ | **Semua Stage ($1 \rightarrow 6$)** |
| Menambahkan Komentar Asistensi / Revisi (*Hybrid Timestamp*) | Ya (Catatan Lapangan) | Ya (Balasan) | **Ya (Utama)** |
| Mencentang Selesai (*Resolve*) Poin Revisi | Tidak | **Ya** | **Ya** |
| Mengirim Notifikasi Template via WhatsApp Direct | **Ya** | **Ya** | **Ya** |
| Mengelola *Global Asset Library* (B-Roll) | **Ya** | **Ya** | **Ya** |

---

## 4. Alur Pipeline Konten (6 Tahapan Baku)

Setiap item konten di dalam proyek rumah memiliki status tahapan bernilai integer $1$ hingga $6$. Di bagian atas setiap kartu konten, status ini ditampilkan melalui **6-Step Segmented Progress Bar** (6 balok horizontal tanpa *border* yang terisi warna sesuai tahapan aktif):

1. **Stage 1: Schedule Shoot**  
   Rencana pengambilan gambar telah dibuat, memuat jenis konten dan jadwal tanggal kunjungan lapangan.
2. **Stage 2: Footage Uploaded**  
   *Videographer* telah selesai mengambil gambar di lokasi proyek dan menempelkan tautan folder Google Drive *raw footage*.
3. **Stage 3: Asistensi**  
   *Video Editor* telah mengolah *footage* menjadi *draft* video dan menempelkan tautan hasil editan untuk diperiksa oleh *Manager*.
4. **Stage 4: Revisi**  
   *Manager* memberikan daftar catatan revisi (dengan atau tanpa *timestamp*) yang harus diperbaiki oleh *Editor*.
5. **Stage 5: Ready to Post / Scheduled**  
   Seluruh poin revisi telah diselesaikan (*Resolved*), video telah disetujui oleh *Manager*, dan siap dijadwalkan tayang.
6. **Stage 6: Published**  
   Konten telah diunggah ke kanal media sosial resmi perusahaan.

---

## 5. Spesifikasi Fitur Fungsional (Functional Requirements)

### 5.1. Autentikasi & Persistent Session (FR-AUTH)
* **FR-AUTH-01:** Pengguna masuk menggunakan Email dan Password yang dikelola oleh Supabase Auth.
* **FR-AUTH-02:** Konfigurasi sesi wajib menggunakan penyimpanan lokal persisten (`persistSession: true`, `autoRefreshToken: true`). Selama pengguna tidak menekan tombol *Logout* secara manual, sesi login tetap aktif meskipun aplikasi atau *browser* di perangkat *mobile* ditutup selama berminggu-minggu.
* **FR-AUTH-03:** Header aplikasi menampilkan nama pengguna dan label perannya (*Videographer*, *Editor*, atau *Manager*).

### 5.2. Dashboard Proyek Rumah (FR-PROJ)
* **FR-PROJ-01:** Menampilkan daftar proyek rumah dalam tata letak *grid* responsif (1 kolom di *mobile*, 2 kolom di *tablet*, 3 kolom di *desktop*).
* **FR-PROJ-02:** Setiap kartu proyek menampilkan:
  * Nama Proyek Rumah dan Lokasi.
  * Ringkasan metrik konten dalam kotak permukaan lembut (`#F8FAFC`): Total Konten, Sedang Berjalan (*Shoot / Edit / Revisi*), dan Selesai (*Published*).
  * Bar progres keseluruhan dokumentasi proyek rumah tersebut.
* **FR-PROJ-03:** Tersedia filter tab di bagian atas untuk memisahkan proyek berstatus **Active** (sedang dibangun) dan **Completed** (sudah selesai/arsip), serta kolom pencarian cepat berdasarkan nama proyek.

### 5.3. Halaman Rincian Proyek & Kartu Konten (FR-CONT)
* **FR-CONT-01:** Di dalam satu proyek rumah, pengguna dapat memfilter daftar konten berdasarkan:
  * **Jenis Konten:** *Semua*, *Reels*, *TikTok*, *YouTube Shorts*, *YouTube Long-form*.
  * **Tahapan Pipeline:** Geseran horizontal (*horizontal scrollable filter*) untuk memilih *Stage 1* hingga *Stage 6*.
* **FR-CONT-02:** Tanggal kunjungan lapangan (*Visit Date*) dapat diubah sewaktu-waktu jika terjadi pergeseran jadwal syuting di proyek karena faktor cuaca atau kesiapan lapangan.
* **FR-CONT-03:** Setiap kartu konten memuat dua blok tautan terpisah:
  * **Folder Raw Footage:** Dilengkapi tombol buka tautan langsung dan tombol salin tautan (*Copy URL*).
  * **File Hasil Edit:** Dilengkapi tombol buka video pratinjau dan tombol salin tautan.
* **FR-CONT-04:** Perubahan tahapan (*stage*) dapat dilakukan langsung dari kartu konten menggunakan kontrol *step* cepat yang memicu pembaruan data secara *real-time*.

### 5.4. Sistem Asistensi & Komentar Hybrid Timestamp (FR-FEED)
* **FR-FEED-01:** Menekan tombol **Catatan & Revisi** pada kartu konten akan membuka panel diskusi kontekstual:
  * Pada layar *Desktop* ($\ge 768\text{px}$): Muncul sebagai **Slide-over Side Drawer** dari sisi kanan layar.
  * Pada layar *Mobile* ($< 768\text{px}$): Muncul sebagai **Bottom Sheet** dari bagian bawah layar agar mudah dijangkau ibu jari.
* **FR-FEED-02 (Input Hybrid):** Formulir penambahan catatan memiliki dua *input*:
  * **Kolom Timestamp (Opsional):** Berukuran ringkas dengan format `MM:SS` (contoh: `00:14` atau `01:25`).
  * **Kolom Komentar (Wajib):** Teks instruksi revisi atau catatan asistensi.
  * Jika kolom *timestamp* diisi, sistem menampilkan penanda waktu di sebelah kiri komentar. Jika dikosongkan, komentar tampil sebagai catatan umum (*General Note*).
* **FR-FEED-03 (Checklist Penyelesaian):** Setiap item komentar memiliki kotak centang (*checkbox*). Saat *Video Editor* mencentang komentar, status item berubah menjadi *Resolved* (teks dicoret halus dengan warna *muted*) dan indikator progres revisi pada kartu konten (misal: `3/4 Selesai`) langsung diperbarui secara *real-time*.

### 5.5. Integrasi Pengiriman Pesan WhatsApp Direct (FR-WA)
* **FR-WA-01:** Tanpa memerlukan langganan API berbayar, sistem merangkai URL `https://wa.me/{nomor_wa_tujuan}?text={pesan_terenkode}` secara otomatis berdasarkan data proyek, judul konten, tanggal kunjungan, tautan folder, dan nomor WhatsApp PIC terkait.
* **FR-WA-02:** Tombol aksi kirim WhatsApp menyesuaikan konteks tahapan konten saat itu:

| Tahapan Konten | Target Penerima | Template Pesan Otomatis |
| :--- | :--- | :--- |
| **Stage 2: Footage Uploaded** | PIC Editor | `Halo {Nama Editor}, footage untuk proyek *{Nama Proyek}* pada konten *{Judul Konten}* ({Jenis Konten} - Kunjungan: {Tanggal}) sudah diunggah. Tautan Raw Footage: {Link Raw} — Silakan cek di BinaSync.` |
| **Stage 3: Asistensi** | Manager | `Halo {Nama Manager}, draft editan untuk konten *{Judul Konten}* pada proyek *{Nama Proyek}* sudah siap untuk asistensi. Tautan Video: {Link Edit} — Mohon periksa dan berikan catatan di BinaSync.` |
| **Stage 4: Revisi** | PIC Editor | `Halo {Nama Editor}, terdapat {Jumlah Revisi Belum Selesai} catatan revisi baru untuk konten *{Judul Konten}* pada proyek *{Nama Proyek}*. Rincian catatan dan timestamp sudah dimasukkan ke BinaSync.` |
| **Stage 5: Ready to Post** | Manager | `Halo {Nama Manager}, seluruh revisi untuk konten *{Judul Konten}* ({Nama Proyek}) telah diselesaikan dan kini berstatus *Ready to Post*. Tautan Video Final: {Link Edit}` |

### 5.6. Global Asset Library / B-Roll (FR-ASSET)
* **FR-ASSET-01:** Halaman khusus yang dapat diakses dari navigasi utama untuk menyimpan tautan folder aset produksi yang dapat dipakai lintas proyek rumah.
* **FR-ASSET-02:** Dilengkapi pengelompokan kategori: *Drone Kawasan*, *Detail Material*, *Template Grafis & Bumper*, serta *Musik & SFX*.

---

## 6. Arsitektur Teknis & Skema Database (Supabase)

### 6.1. Skema Tabel PostgreSQL & Row Level Security (RLS)
Jalankan skrip SQL berikut pada **SQL Editor** Supabase untuk membangun struktur tabel dan kebijakan aksesnya:

```sql
-- 1. Tabel Profil Pengguna (Berelasi 1-to-1 dengan auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  role TEXT CHECK (role IN ('Videographer', 'Editor', 'Manager')) NOT NULL,
  whatsapp_number TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Proyek Rumah
CREATE TABLE public.projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_name TEXT NOT NULL,
  location TEXT NOT NULL,
  project_status TEXT CHECK (project_status IN ('Active', 'Completed')) DEFAULT 'Active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Item Konten per Proyek Rumah
CREATE TABLE public.contents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  content_type TEXT CHECK (content_type IN ('Reels', 'TikTok', 'YouTube Shorts', 'YouTube Long-form')) NOT NULL,
  visit_date DATE NOT NULL,
  pipeline_stage INT CHECK (pipeline_stage BETWEEN 1 AND 6) DEFAULT 1 NOT NULL,
  raw_footage_url TEXT DEFAULT '',
  edited_video_url TEXT DEFAULT '',
  videographer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  editor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Catatan Asistensi & Revisi (Hybrid Timestamp)
CREATE TABLE public.feedbacks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content_id UUID REFERENCES public.contents(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  video_timestamp TEXT DEFAULT NULL, -- Opsional, format "MM:SS"
  comment_text TEXT NOT NULL,
  is_resolved BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabel Global Asset Library (B-Roll)
CREATE TABLE public.assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  asset_name TEXT NOT NULL,
  category TEXT CHECK (category IN ('Drone Kawasan', 'Detail Material', 'Template Grafis & Bumper', 'Musik & SFX')) NOT NULL,
  description TEXT DEFAULT '',
  drive_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mengaktifkan Row Level Security (RLS) untuk seluruh tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;

-- Kebijakan Akses Internal (Seluruh pengguna terautentikasi dapat membaca & memperbarui data sesuai alur kerja)
CREATE POLICY "Authenticated users full access on profiles" ON public.profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users full access on projects" ON public.projects FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users full access on contents" ON public.contents FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users full access on feedbacks" ON public.feedbacks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users full access on assets" ON public.assets FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Mengaktifkan Publikasi Realtime pada tabel contents dan feedbacks
ALTER PUBLICATION supabase_realtime ADD TABLE public.contents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.feedbacks;
```

### 6.2. Konfigurasi Tailwind CSS (`tailwind.config.js`)
Konfigurasi berikut mengunci penggunaan font `Inter`, membatasi ketebalan huruf maksimal di `600` (*SemiBold*), serta menyediakan utilitas *ambient shadow* untuk kartu tanpa garis tepi:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      fontWeight: {
        normal: '400',
        medium: '500',
        semibold: '600',
        // Mengarahkan panggilan bold ke 600 agar tidak ada teks yang melebihi SemiBold
        bold: '600',
        extrabold: '600',
      },
      colors: {
        canvas: '#F3F5F8',
        surface: '#FFFFFF',
        subtle: '#F8FAFC',
        brand: {
          DEFAULT: '#0284C7',
          hover: '#0369A1',
          light: '#E0F2FE',
        },
      },
      boxShadow: {
        'card': '0 4px 20px -2px rgba(15, 23, 42, 0.05), 0 2px 6px -1px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 10px 25px -4px rgba(15, 23, 42, 0.08), 0 4px 10px -2px rgba(15, 23, 42, 0.04)',
        'float': '0 20px 30px -10px rgba(15, 23, 42, 0.12)',
      }
    },
  },
  plugins: [],
}
```

### 6.3. Konfigurasi Supabase Client untuk Persistent Session (`src/lib/supabaseClient.js`)
```javascript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    storageKey: 'binasync-persistent-auth',
    storage: window.localStorage,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
```

---

## 7. Standar Pengalaman Pengguna Mobile (Mobile-First UX)

1. **Ergonomi Area Sentuh (Touch Targets):** Seluruh tombol interaktif pada kartu konten (seperti tombol ubah *stage*, buka tautan Google Drive, buka panel revisi, dan kirim WhatsApp) wajib memiliki tinggi minimal $42\text{px}$ hingga $48\text{px}$ agar mudah ditekan di layar *smartphone* tanpa salah sentuh.
2. **Navigasi Bawah (Bottom Navigation Bar):** Pada layar *mobile*, navigasi utama diletakkan menetap di bagian bawah layar (*Floating/Fixed Bottom Bar* dengan *soft shadow* tanpa *border*) yang memuat tab: **Proyek Rumah**, **Tugas Saya**, dan **Asset Library**.
3. **Validasi Tautan Otomatis:** Saat *Videographer* atau *Editor* menempelkan tautan folder atau video, sistem secara otomatis memastikan awalan protokol `https://` terpasang agar tombol pembuka tautan dan pesan WhatsApp selalu dapat diklik dengan benar.

---

## 8. Tahapan Rencana Eksekusi (Roadmap Pengembangan)

* **Tahap 1 — Fondasi & Autentikasi:** Setup proyek React (Vite) + Tailwind CSS + Google Fonts (`Inter` 400, 500, 600), pembuatan tabel di Supabase, serta implementasi halaman Login dengan *persistent session*.
* **Tahap 2 — Dashboard Proyek Rumah:** Pembuatan halaman daftar proyek dengan kartu *borderless* berbayangan lembut, fitur pencarian, filter status proyek, serta modal tambah/edit proyek rumah.
* **Tahap 3 — Pipeline Konten & Integrasi Link:** Pembuatan halaman rincian proyek, filter jenis konten & tahapan, komponen *6-Step Segmented Progress Bar*, serta manajemen tautan *raw footage* dan *hasil edit*.
* **Tahap 4 — Panel Revisi Hybrid & Generator WhatsApp:** Implementasi *Responsive Drawer / Bottom Sheet* untuk komentar ber-*timestamp* opsional, fitur *checklist* penyelesaian revisi *real-time*, dan tombol generator pesan WhatsApp.
* **Tahap 5 — Global Asset Library & Finalisasi:** Pembuatan halaman penyimpanan tautan B-Roll lintas proyek dan pengujian responsivitas di perangkat *mobile*.