export interface CpgPageSection {
  id: string;
  chapter: 'Pengenalan' | 'Bab 1: SOP Utama' | 'Bab 1: Lampiran (1–28)' | 'Bab 2: Lokap' | 'Bab 3: Nelayan Laut Dalam' | 'Bab 4: Fasiliti Swasta' | 'Rujukan';
  pdfPages: string;
  docPages: string;
  title: string;
  summary: string;
  systemRequirements: string[];
  linkedModule: 'Papan Pemuka' | 'Pendispensan & Kedatangan' | 'Pesakit & Temujanji' | 'Makmal & Urin' | 'Reten & Stok' | 'Kes Khas';
}

export const CPG_PAGE_ANALYSIS: CpgPageSection[] = [
  {
    id: 'p1-8',
    chapter: 'Pengenalan',
    pdfPages: 'Hal. 1–8',
    docPages: 'Kulit, i–iii',
    title: 'Kulit, Kata Aluan KPK, Sekapur Sirih, Terminologi & Kandungan Induk',
    summary:
      'Edisi Kedua (Mei 2016) oleh Bahagian Kawalan Penyakit KKM. Mencatat impak nasional sejak Okt 2005 (85,626 pesakit berdaftar, kes HIV melalui PDS turun dari 69.7% [2004] kepada 16.8% [2015]) serta definisi rasmi DOT, DBB, OKT, Unit Dos, Dos Pre-prepared, Pengamal Perubatan dan PPF Diiktiraf.',
    systemRequirements: [
      'Menyokong peranan pengguna rasmi KKM (Pengamal Perubatan, Pegawai Farmasi, PPF Diiktiraf, PPP/JT, PPK).',
      'Menggunakan terminologi rasmi KKM (DOT, DBB, OKT, Cicir, SPUB-Methadone, M1M) di seluruh antaramuka.',
    ],
    linkedModule: 'Papan Pemuka',
  },
  {
    id: 'p9-17',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 9–17',
    docPages: 'm/s 1–9',
    title: 'Seksyen 1.0–4.0: Pengenalan, Objektif & 11 Polisi Rawatan Methadone',
    summary:
      'Menggariskan farmakologi methadone (tindakan >24 jam secara oral), objektif pengurangan mudarat (HIV, Hep B/C, opiat, sosioekonomi), dan 11 polisi wajib: daftar wajib, percuma warganegara, preskriber terlatih (≥8 jam/5 hari), perbaharui preskripsi setiap susulan, DOT harian, DBB pesakit stabil sahaja, Akta Racun 1952 & susulan ≥ setiap 3 bulan.',
    systemRequirements: [
      'Pendaftaran wajib setiap pesakit dengan ID unik & status warganegara.',
      'Amaran automatik apabila preskripsi menghampiri/melebihi had maksima 3 bulan.',
    ],
    linkedModule: 'Pesakit & Temujanji',
  },
  {
    id: 'p18-20',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 18–20',
    docPages: 'm/s 10–12',
    title: 'Seksyen 5.0–6.0: Kriteria Kelayakan DSM-5, Pemberhentian & Pematuhan Pesakit',
    summary:
      'Kriteria inklusi (opiat utama DSM-5, ≥18 tahun, sukarela, patuh) & eksklusi (bukan opiat, <1 tahun tanpa konsultasi pakar, kegagalan hepatik teruk, hipersensitif, penyakit mental tak terkawal, MAOI ≤14 hari). Polisi kritikal: Ujian urin positif dadah / polisubstan BUKANLAH kriteria untuk memberhentikan atau menangguhkan rawatan.',
    systemRequirements: [
      'Senarai semak inklusi/eksklusi (Lampiran 1) & rekod tandatangan kontrak (Lampiran 2) semasa daftar.',
      'Peringatan klinikal non-punitif dipaparkan automatik apabila ujian urin merekodkan keputusan positif.',
    ],
    linkedModule: 'Pesakit & Temujanji',
  },
  {
    id: 'p21-23',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 21–23',
    docPages: 'm/s 13–15',
    title: 'Seksyen 7.0–8.0: Pendaftaran, Pemeriksaan Fizikal & 6 Ujian Saringan/Pemantauan',
    summary:
      'Prosedur pendaftaran (Lampiran 4, OTI, WHOQOL, Kad ID), pemeriksaan fizikal menyeluruh, serta jadual 6 saringan wajib: HIV RTK + pengesahan tahunan, Hep B/C tahunan jika negatif, LFT awal (<1 bulan) & tahunan, Urin dadah berkala (pra-induksi, mingguan x4, 2-mingguan x1 bln, rawak bulanan), EKG QTc tahunan jika dos >100mg (450–500ms & >500ms), dan TB X-ray awal + saringan simptomatik setiap temujanji.',
    systemRequirements: [
      'Enjin amaran EKG automatik jika dos pesakit > 100mg dan pengkelasan selang QTc (<450 / 450–500 / >500 ms).',
      'Borang saringan simptomatik TB bersepadu pada setiap rekod temujanji susulan.',
      'Penjejakan aliran kerja HIV RTK Reaktif → Pengesahan Darah → Notifikasi PKD.',
    ],
    linkedModule: 'Makmal & Urin',
  },
  {
    id: 'p24-25',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 24–25',
    docPages: 'm/s 16–17',
    title: 'Seksyen 9.1–9.5: Induksi (20–30mg), Pentitratan & Pengekalan (60–80mg)',
    summary:
      'Induksi 20–30mg (maks 40mg) tanpa perlu tunggu keputusan makmal; pantau kesan puncak 3–4 jam; +5mg suplementari jika withdrawal selepas 4 jam. Pentitratan: JANGAN naikkan dos dalam 3 hari pertama; naik 5–10mg setiap 3 hari; maks +20mg/minggu; maks hujung minggu 1 ≤50mg. Pengekalan berkesan lazimnya 60–80mg dengan ambil kira interaksi ARV/anti-TB/kehamilan.',
    systemRequirements: [
      'Paparan fasa rawatan (Induksi / Pentitratan / Pengekalan / Detoksifikasi) dan panduan had kenaikan dos selamat.',
      'Nota interaksi ubat (anti-TB, ARV, psikotropik) pada profil klinikal pesakit.',
    ],
    linkedModule: 'Pendispensan & Kedatangan',
  },
  {
    id: 'p26-28',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 26–28',
    docPages: 'm/s 18–20',
    title: 'Seksyen 9.6–9.7: Polisi Dos Bawa Balik (DBB) & Jadual Dos Tertinggal (Missed Dose)',
    summary:
      'DBB maks 3 hari (boleh lanjut 6 hari berperingkat; >6 hari kes khas berdokumen); pencairan unit dos wajib kecuali >6 hari; preskripsi tamat tarikh membatalkan DBB automatik. Jadual 9.7.1 Dos Tertinggal: 1 hari (sama), 2 hari (sama jika tiada intoksikasi), 3 hari (>60mg separuh, 30–60mg beri 30mg, <30mg sama), 4 hari (40mg atau separuh mana lebih rendah & rujuk MO), ≥5 hari (tangguh/induksi semula).',
    systemRequirements: [
      'Kalkulator automatik Jadual 9.7.1 berdasarkan jurang tarikh dos terakhir.',
      'Sekatan automatik pendispensan biasa jika tertinggal ≥5 hari dan pembatalan DBB jika preskripsi tamat tempoh.',
    ],
    linkedModule: 'Pendispensan & Kedatangan',
  },
  {
    id: 'p29-32',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 29–32',
    docPages: 'm/s 21–24',
    title: 'Seksyen 9.8–9.10: Jadual Rawatan Susulan, Pertukaran Farmakoterapi & Detoksifikasi',
    summary:
      'Kekerapan susulan: M1–M2 (2x/minggu), M3–M4 (1x/minggu), M5–M8 (2x/bulan), seterusnya ≥ setiap 3 bulan. Pertukaran Buprenorphine/Naloxone (≤8mg, tunggu 24j, mula ≤40mg) & Naltrexone (tunggu ≥72j, mula ≤20mg). Detoksifikasi: turun 10mg/minggu hingga 40mg, kemudian 5mg/minggu (sekali seminggu sahaja).',
    systemRequirements: [
      'Penjanaan cadangan tarikh temujanji susulan secara automatik mengikut tempoh rawatan pesakit.',
    ],
    linkedModule: 'Pesakit & Temujanji',
  },
  {
    id: 'p33-42',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 33–42',
    docPages: 'm/s 25–34',
    title: 'Seksyen 10.1–10.11: Prosedur Keadaan Tertentu (Ramadan, Lokap, Luar Negara, Haji, Nelayan, Wad, Overdos, Split-Dose & FRAMES)',
    summary:
      'Protokol khas Ramadan (30 Syaaban: 1 DOT + 1 DBB sahur), Lokap OKT, Luar Negara/Umrah (notis 1 bulan, surat BPF), Haji (3+3 DBB + hingga 7 hari wuquf), Nelayan (DBB 4–14 hari), Wad, Intoksikasi (tangguh dos), Overdos Methadone (protokol ED Naloxone 2.0mg IV / 0.01mg/kg, pantau 10–24 jam), Split-Dose (pakar sahaja, 2 botol OM/ON), dan tingkah laku sukar (FRAMES).',
    systemRequirements: [
      'Togol Mod Ramadan pada kaunter pendispensan & kategori khas pesakit (Nelayan, OKT, Split-Dose, Luar Negara).',
      'Senarai semak saringan intoksikasi sebelum dispen + rujukan pantas protokol kecemasan Overdos & Naloxone.',
    ],
    linkedModule: 'Kes Khas',
  },
  {
    id: 'p43-48',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 43–48',
    docPages: 'm/s 35–40',
    title: 'Seksyen 11.0–11.9: Tatacara Pendispensan, Pencairan, Pelabelan & Perekodan Psikotropik',
    summary:
      'Waktu operasi 8pg–5ptg / M1M / SPUB. Preskripsi sah 9 elemen (tempoh maks 3 bulan). Penstoran kabinet berkunci <25°C. Pencairan: DOT ≥30ml; DBB ≤25mg → ≥30ml, >25mg → ≥50ml; kehadiran ≥2 anggota. Pelabelan wajib Akta Racun 1952. Perekodan Psikotropik: kronologi tanpa ruang kosong, check-and-found harian, simpan 2 tahun, dakwat merah (terima) & hitam (keluar).',
    systemRequirements: [
      'Pengiraan automatik isipadu sirap (5mg/ml) dan paras pencairan (30ml / 50ml / pengecualian >6 hari).',
      'Janaan pratonton & cetak Label DBB patuh Lampiran 21 serta buku lejar stok dengan warna dakwat merah/hitam & Check-and-Found harian.',
      'Medan wajib "Anggota Saksi" bagi mematuhi syarat kehadiran ≥2 anggota (Seksyen 11.4.6).',
    ],
    linkedModule: 'Reten & Stok',
  },
  {
    id: 'p49-50',
    chapter: 'Bab 1: SOP Utama',
    pdfPages: 'Hal. 49–50',
    docPages: 'm/s 41–42',
    title: 'Seksyen 12.0–14.0: Kaunseling, Reten Bulanan (5/10/15 hb), Insiden & Perpindahan',
    summary:
      'Jadual kaunseling berstruktur (Lampiran 23). Penghantaran reten bulanan ke PKD (<5hb), JKN (<10hb), dan KKM (<15hb) menggunakan Lampiran 24A & 24B. Pelaporan insiden dalam seminggu (Lampiran 26) dan perpindahan pesakit bersama surat rujukan (Lampiran 27).',
    systemRequirements: [
      'Penjanaan automatik Reten 24A & 24B beserta eksport CSV/cetakan sebelum 5hb setiap bulan.',
    ],
    linkedModule: 'Reten & Stok',
  },
  {
    id: 'p51-65',
    chapter: 'Bab 1: Lampiran (1–28)',
    pdfPages: 'Hal. 51–65',
    docPages: 'm/s 43–57',
    title: 'Lampiran 1–6: Kelayakan, Kontrak, Carta Alir, Maklumat Peribadi, OTI & WHOQOL-BRIEF',
    summary:
      'Borang piawai kemasukan: Lampiran 1 (Inklusi/Eksklusi), Lampiran 2 (Kontrak Persetujuan 9 syarat), Lampiran 3 (Carta Alir Rawatan & semakan 12/52 & 24/52), Lampiran 4 (Demografi, sejarah dadah, serenti/penjara, sumber rujukan), Lampiran 5 (OTI 6 seksyen + Visit 1 Checklist), dan Lampiran 6 (WHOQOL-BRIEF 26 soalan BM).',
    systemRequirements: [
      'Borang pendaftaran pesakit digital berpandukan Lampiran 1, 2 & 4 dengan penjejakan status OTI/WHOQOL.',
    ],
    linkedModule: 'Pesakit & Temujanji',
  },
  {
    id: 'p66-70',
    chapter: 'Bab 1: Lampiran (1–28)',
    pdfPages: 'Hal. 66–70',
    docPages: 'm/s 58–62',
    title: 'Lampiran 7–11: Kad ID, Carta Alir HIV RTK, Borang Darah, LFT Tahunan & Ujian Urin',
    summary:
      'Lampiran 7 (Kad ID Pesakit), Lampiran 8 (Carta Alir HIV RTK: Pra-kaunseling → RTK → Reaktif hantar makmal → Positif notifikasi PKD), Lampiran 9 (Borang Darah HIV/Hep B/Hep C/LFT & rujukan positif), Lampiran 10 (Jadual LFT Tahunan Tahun 0–7), dan Lampiran 11 (Borang Ujian Urin 4 panel: Opiate, Cannabis, ATS, Benzo bagi M1–M4, M6, M8 & Bulan 3–12 Rawak).',
    systemRequirements: [
      'Modul Makmal khusus meniru struktur Lampiran 8, 9, 10 dan jadual saringan urin 4-panel Lampiran 11.',
    ],
    linkedModule: 'Makmal & Urin',
  },
  {
    id: 'p71-79',
    chapter: 'Bab 1: Lampiran (1–28)',
    pdfPages: 'Hal. 71–79',
    docPages: 'm/s 63–71',
    title: 'Lampiran 12–18: Penilaian Stabiliti DBB, Kontrak DBB, Ramadan & Perjalanan Luar Negara/Haji',
    summary:
      'Lampiran 12 mengkelaskan Tahap Penyeliaan (Tinggi 0 DBB, Sederhana 1–2, Rendah 2–3, Sangat Rendah 4–6) melalui 3 penilai (Doktor, Farmasi, PPP). Lampiran 13 (Kontrak DBB 4 tandatangan), Lampiran 14 (Carta Alir Ramadan), Lampiran 15–17 (Surat Pengesahan, Overseas Travel Request & Authorisation Letter BPF), dan Lampiran 18 (Rekod Pendispensan Haji 50 hari).',
    systemRequirements: [
      'Alat Penilaian Stabiliti DBB interaktif 3-bahagian yang mengira tahap penyeliaan secara automatik.',
    ],
    linkedModule: 'Pesakit & Temujanji',
  },
  {
    id: 'p80-85',
    chapter: 'Bab 1: Lampiran (1–28)',
    pdfPages: 'Hal. 80–85',
    docPages: 'm/s 72–77',
    title: 'Lampiran 19–23: Preskripsi, Carta Alir/Proses Pendispensan, Label, Daftar Psikotropik & Kaunseling',
    summary:
      'Lampiran 19 (Borang Preskripsi & Rekod Administrasi TH/mg), Lampiran 20_CA/PK (6 langkah kerja pendispensan termasuk galak pesakit bercakap selepas telan), Lampiran 21 (Format Label DBB merah/hitam), Lampiran 22 (Daftar Preskripsi Psikotropik — nota wajib bound book), dan Lampiran 23 (Jadual Kaunseling Minggu 2,3,4,5,7,9,11,13,15,18,21,24).',
    systemRequirements: [
      'Aliran kerja pendispensan berpandu 6 langkah, pratonton Label Lampiran 21, Lejar Lampiran 22, dan penjejak minggu kaunseling Lampiran 23.',
    ],
    linkedModule: 'Pendispensan & Kedatangan',
  },
  {
    id: 'p86-97',
    chapter: 'Bab 1: Lampiran (1–28)',
    pdfPages: 'Hal. 86–97',
    docPages: 'm/s 78–89',
    title: 'Lampiran 24A–28: Reten Bulanan, Formula Retensi, TOP, Insiden, Rujukan & Senarai Tugas 6 Jawatan',
    summary:
      'Lampiran 24A (Reten Bulanan + definisi Cicir = tidak hadir 3 bulan berturut-turut + formula Kadar Retensi), Lampiran 24B (Reten Status Penyakit & Ko-infeksi), Lampiran 25 (Treatment Outcome Profile), Lampiran 26 (Notifikasi Insiden), Lampiran 27 (Surat Rujukan Pindah), dan Lampiran 28 (perincian tugas MO, PF, PPF, PPP Kanan, PPP/JT & PPK).',
    systemRequirements: [
      'Pengiraan automatik formula Kadar Retensi Lampiran 24A dan jadual silang ko-infeksi Lampiran 24B.',
    ],
    linkedModule: 'Reten & Stok',
  },
  {
    id: 'p98-108',
    chapter: 'Bab 2: Lokap',
    pdfPages: 'Hal. 98–108',
    docPages: 'm/s 90–100',
    title: 'Garis Panduan Pendispensan Methadone Di Lokap (KKM & PDRM)',
    summary:
      'Kelulusan KPK 5 Nov 2012 & kuatkuasa PDRM 22 Jul 2014. Khusus untuk penyambungan rawatan OKT berdaftar (bukan induksi/re-induksi), DOT sahaja tanpa DBB, notifikasi waktu bekerja ke PKD (Lampiran 3), pemeriksaan MO di lokap, keselamatan 1 OKT pada satu masa, serta surat rujukan/salinan carta diserahkan semula kepada OKT selepas bebas.',
    systemRequirements: [
      'Kategori khas "Tahanan Lokap (OKT)" yang mengunci mod pendispensan kepada DOT sahaja walaupun pesakit layak DBB sebelum ini.',
    ],
    linkedModule: 'Kes Khas',
  },
  {
    id: 'p109-116',
    chapter: 'Bab 3: Nelayan Laut Dalam',
    pdfPages: 'Hal. 109–116',
    docPages: 'm/s 101–108',
    title: 'Garis Panduan Pendispensan Methadone Untuk Nelayan Laut Dalam (KKM, LKIM & PDRM)',
    summary:
      'Menangani risiko HIV tinggi dalam kalangan nelayan (kajian CERIA UM 2012: 37.4% PDS, 26% HIV+). Fasa induksi dijalankan harian / musim tengkujuh; selepas stabil ≥3 bulan (Lampiran 12), MO boleh meluluskan DBB 4–14 hari dengan dokumen Kad Nelayan + pergerakan Jabatan Laut (>14 hari rujuk Pegawai AIDS Negeri). Tempoh >1 minggu dibekalkan kepekatan asal + arahan pencairan bertulis.',
    systemRequirements: [
      'Kategori "Nelayan Laut Dalam" membenarkan julat DBB hingga 14 hari dengan pengiraan automatik pengecualian pencairan (>6 hari).',
    ],
    linkedModule: 'Kes Khas',
  },
  {
    id: 'p117-143',
    chapter: 'Bab 4: Fasiliti Swasta',
    pdfPages: 'Hal. 117–143',
    docPages: 'm/s 109–135',
    title: 'Garis Panduan Pengurusan Rawatan Methadone Di Fasiliti Swasta & Kolaborasi KKM',
    summary:
      'Meliputi 352 fasiliti swasta (44,361 pesakit, SPIKE 2015). Pematuhan Akta 586, Permit MySPIKES, Peraturan Racun 1989 (Peraturan 11, 19, 22, 23 bound book 2 tahun, 24 kunci doktor, 28 pelabelan), audit JKN/UKAPS (notis 2 minggu), kolaborasi ubat percuma KKM (caj pengurusan RM5–RM15 sahaja), borang KEW.PS-11, FIFO/FEFO, dan Reten Farmasi termasuk 12 jenis kesan sampingan.',
    systemRequirements: [
      'Peringatan pematuhan Peraturan 23 (bound book fizikal wajib disenggara di samping sistem offline) & pemantauan kesan sampingan.',
    ],
    linkedModule: 'Reten & Stok',
  },
  {
    id: 'p144-146',
    chapter: 'Rujukan',
    pdfPages: 'Hal. 144–146',
    docPages: 'm/s 136–138',
    title: 'Senarai 34 Rujukan Saintifik & Polisi Antarabangsa/Nasional',
    summary:
      'Merangkumi rujukan bukti klinikal Malaysia (KKM IBBS 2009–2014, World Bank ROI 2013, Ramli et al. 2011) serta garis panduan rujukan WHO/UNODC, Australia (NSW/DASC), UK, New Zealand dan Ontario (CPSO 2011).',
    systemRequirements: [
      'Akses terus kepada fail PDF asal CPG KKM Mei 2016 untuk semakan klinikal pantas di kaunter.',
    ],
    linkedModule: 'Papan Pemuka',
  },
];

export interface BrainstormPillar {
  id: string;
  number: string;
  title: string;
  painPoint: string;
  offlineSolution: string;
  cpgAnchor: string;
}

export const BRAINSTORM_PILLARS: BrainstormPillar[] = [
  {
    id: 'offline-pwa',
    number: '01',
    title: 'Seni Bina Offline-First (PWA + IndexedDB + Backup JSON)',
    painPoint:
      'Klinik Kesihatan luar bandar, jeti nelayan (LKIM), dan sesi lokap PDRM sering berdepan capaian internet tidak stabil atau tiada liputan.',
    offlineSolution:
      'Semua data pesakit, pendispensan, makmal, urin dan lejar stok disimpan secara lokal (IndexedDB/LocalStorage) dengan Service Worker PWA. Disokong eksport/import sandaran JSON untuk pertukaran komputer atau arkib bulanan.',
    cpgAnchor: 'Bab 1 (Seksyen 4.1), Bab 2 (Lokap), Bab 3 (Nelayan)',
  },
  {
    id: 'safety-engine',
    number: '02',
    title: 'Enjin Keselamatan Klinikal Automatik di Kaunter Pendispensan',
    painPoint:
      'Pengiraan manual jurang hari tertinggal (Jadual 9.7.1), nisbah pencairan DBB, dan semakan tamat tempoh preskripsi berisiko menyebabkan kesilapan dos atau terlebih dos (overdose).',
    offlineSolution:
      'Sistem mengira hari tertinggal secara masa nyata, mencadangkan dos selamat mengikut Jadual 9.7.1, menyekat pendispensan biasa jika ≥5 hari (wajib re-induksi MO), membatalkan DBB automatik jika preskripsi tamat tempoh, dan mengira sukatan pencairan (30ml / 50ml / pengecualian >6 hari).',
    cpgAnchor: 'Seksyen 9.6.11, 9.7.1, 10.7–10.8, 11.4.2 & 11.4.4',
  },
  {
    id: 'lab-urine-loop',
    number: '03',
    title: 'Pemantauan Proaktif Darah, HIV RTK, EKG QTc & Urin Berkala',
    painPoint:
      'Rekod kertas berasingan (Lampiran 8, 9, 10, 11) menyebabkan ujian LFT/HIV tahunan, EKG bagi dos >100mg, atau saringan urin rawak mudah terlepas pandang.',
    offlineSolution:
      'Satu papan makmal bersepadu yang memicu amaran jika dos >100mg tiada EKG, mengesan HIV RTK Reaktif untuk pengesahan makmal, menjadualkan saringan urin 4-panel (Opiate, Cannabis, ATS, Benzo), dan memaparkan peringatan polisi non-punitif KKM.',
    cpgAnchor: 'Seksyen 5.3, 6.13, 8.3.1–8.3.6 & Lampiran 8–11',
  },
  {
    id: 'integrated-followup',
    number: '04',
    title: 'Temujanji Susulan, Saringan TB, Kaunseling & Penilaian DBB Berangkai',
    painPoint:
      'Doktor, Pegawai Farmasi dan PPP mengisi borang berasingan untuk susulan 3 bulan, kaunseling 24 minggu, dan penilaian stabiliti DBB.',
    offlineSolution:
      'Jadual temujanji dijana automatik mengikut fasa rawatan (M1–M2 hingga 3 bulan sekali), disertakan senarai semak simptomatik TB wajib, pelacak minggu kaunseling (Lampiran 23), dan kalkulator Stabiliti DBB 3-peranan (Lampiran 12).',
    cpgAnchor: 'Seksyen 8.3.6, 9.8.3, 12.0 & Lampiran 12, 23',
  },
  {
    id: 'reten-psychotropic',
    number: '05',
    title: 'Automasi Reten KKM (24A/24B) & Penyelarasan Stok Psikotropik (22)',
    painPoint:
      'Kompilasi manual Reten Bulanan sebelum 5hb (PKD) dan pengiraan Kadar Retensi serta baki stok harian mengambil masa berjam-jam setiap bulan.',
    offlineSolution:
      'Setiap transaksi pendispensan menolak baki stok (ml) secara automatik dengan rekod Check-and-Found harian dan menjana Reten 24A/24B serta Kadar Retensi KKM sedia cetak/CSV (dengan peringatan bound book fizikal di bawah Peraturan 23).',
    cpgAnchor: 'Seksyen 11.6, 13.1 & Lampiran 22, 24A, 24B',
  },
];

export interface WorkflowStage {
  step: string;
  title: string;
  roles: string;
  actions: string[];
  output: string;
}

export const INTEGRATED_WORKFLOW_STAGES: WorkflowStage[] = [
  {
    step: '01',
    title: 'Pendaftaran & Saringan Kelayakan',
    roles: 'PPP / JT · Pengamal Perubatan',
    actions: [
      'Semak kriteria inklusi/eksklusi DSM-5 (Lampiran 1)',
      'Tandatangan Kontrak Persetujuan (Lampiran 2) & rekod profil (Lampiran 4)',
      'Jana No. ID Methadone, pemeriksaan fizikal & saringan awal (HIV RTK, Hep B/C, LFT, CXR, Urin pra-induksi)',
    ],
    output: 'Profil Pesakit Aktif & Preskripsi Induksi (20–30mg)',
  },
  {
    step: '02',
    title: 'Kedatangan Harian & Pra-Semakan Keselamatan',
    roles: 'PPK · PPF Diiktiraf · Pegawai Farmasi',
    actions: [
      'Carian pantas pesakit (ID / No. KP / Nama) & pengesahan identiti',
      'Sistem kira hari tertinggal automatik (Jadual 9.7.1) & sahkan tarikh luput preskripsi (≤3 bulan)',
      'Saringan tanda intoksikasi sebelum dos diberikan (Seksyen 10.7–10.8)',
    ],
    output: 'Kelulusan Dos Selamat atau Rujukan Segera MO',
  },
  {
    step: '03',
    title: 'Pendispensan DOT / DBB & Penolakan Stok',
    roles: 'Pegawai Farmasi / PPF Diiktiraf + Anggota Saksi',
    actions: [
      'Kira isipadu sirap (5mg/ml) & pencairan (DOT ≥30ml; DBB 30ml/50ml; >6 hari dikecualikan)',
      'Cetak Label DBB (Lampiran 21) jika diluluskan (biasa / Ramadan / Nelayan 4–14 hari)',
      'Rekod administrasi & tolak baki Lejar Psikotropik (Lampiran 22) secara automatik',
    ],
    output: 'Rekod Kedatangan, Label DBB & Baki Stok Kemaskini',
  },
  {
    step: '04',
    title: 'Saringan Urin Berkala & Makmal (Darah/RTK/EKG)',
    roles: 'PPP / JT · JTMP · Pegawai Perubatan',
    actions: [
      'Jalankan UDS 4-panel (Opiate, Cannabis, ATS, Benzo) mengikut jadual Lampiran 11',
      'Rekod HIV RTK (jika Reaktif → aliran pengesahan & notifikasi PKD), Hep B/C, LFT tahunan',
      'Pantau EKG QTc tahunan bagi dos >100mg (amaran 450–500ms & >500ms)',
    ],
    output: 'Status Klinikal & Amaran Rujukan Pakar/PKD',
  },
  {
    step: '05',
    title: 'Temujanji Susulan, Kaunseling & Stabiliti DBB',
    roles: 'Pengamal Perubatan · Pegawai Farmasi · PPP/Kaunselor',
    actions: [
      'Susulan berkala (M1–M2 hingga setiap 3 bulan) + saringan simptomatik TB wajib',
      'Lengkapkan sesi kaunseling berstruktur Minggu 2 hingga 24 (Lampiran 23)',
      'Penilaian Stabiliti DBB 3-penilai (Lampiran 12) & pembaharuan preskripsi',
    ],
    output: 'Pelan Dos Kemaskini & Kelayakan DBB Baharu',
  },
  {
    step: '06',
    title: 'Jejak Cicir, Reten Bulanan & Sandaran Offline',
    roles: 'PPP · Pegawai Farmasi · Ketua Klinik',
    actions: [
      'Jejak pesakit tertinggal ≥3 hari (default tracing) sebelum mencapai status Cicir (3 bulan)',
      'Jana Reten 24A (Kadar Retensi) & 24B (Status Penyakit) sebelum 5hb untuk PKD',
      'Laksana Check-and-Found harian & muat turun sandaran JSON/CSV secara offline',
    ],
    output: 'Laporan Rasmi PKD/JKN/KKM & Arkib Offline Selamat',
  },
];
