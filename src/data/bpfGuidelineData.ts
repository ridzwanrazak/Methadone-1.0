export interface BpfPageSection {
  id: string;
  category:
    | 'Pengenalan & Polisi'
    | 'Protokol Pendispensan'
    | 'SPUB, Rujukan & Kes Khas'
    | 'Borang Piawai (BR/KEW/SPUB/CP4)'
    | 'Prosedur & Carta Alir (PR1–PR7)'
    | 'Pelabelan & Kestabilan';
  pdfPages: string;
  docPages: string;
  title: string;
  summary: string;
  systemIntegration: string[];
  linkedModule: 'dashboard' | 'dispensing' | 'patients' | 'labs' | 'reten';
}

export const BPF_PAGE_ANALYSIS: BpfPageSection[] = [
  {
    id: 'bpf-p1-4',
    category: 'Pengenalan & Polisi',
    pdfPages: 'Hal. 1–4',
    docPages: 'Kulit, Penyumbang & Kandungan',
    title: 'Kulit, Panel Penyumbang Bahagian Perkhidmatan Farmasi KKM & 22 Tajuk Kandungan',
    summary:
      'Garis Panduan rasmi Bahagian Perkhidmatan Farmasi KKM (ISBN 978-967-5570-04-9) merangkumi 22 tajuk operasi farmasi RTG Methadone termasuk borang piawai (BR1, KEW.PS-10/11, BR3, SPUB_Methadone, CP4/Methadone), 7 Prosedur Kerja (PR1–PR7), 7 Carta Alir (CA1–CA7), Label Rasmi & Profil Kestabilan Duopharma.',
    systemIntegration: [
      'Menyatukan piawaian operasi Farmasi (BPF) bersama SOP Klinikal KKM 2016 dalam satu sistem offline bersepadu.',
    ],
    linkedModule: 'dashboard',
  },
  {
    id: 'bpf-p5',
    category: 'Pengenalan & Polisi',
    pdfPages: 'Hal. 5',
    docPages: 'm/s 1',
    title: 'Polisi Pendispensan Sirap Methadone (Premis, Kunci, Waktu, Rekod 2 Tahun & Label Auksilari)',
    summary:
      'Pendispensan wajib dalam bilik khas berasingan (dilarang melalui kaunter terbuka), kabinet dadah berbahaya berkunci dengan perekodan pergerakan kunci, waktu 8.00pg–4.30ptg, simpanan rekod sulit 2 tahun (termasuk salinan swasta), DOT harian kepekatan rendah & label auksilari wajib.',
    systemIntegration: [
      'Log Pergerakan Kunci Kabinet Dadah Berbahaya direkod secara kronologi dalam modul Reten & Stok.',
      'Label DBB memaparkan arahan auksilari rasmi BPF ("Mesti diambil / ditelan oleh Penama pada hari yang dinyatakan").',
    ],
    linkedModule: 'reten',
  },
  {
    id: 'bpf-p6-7',
    category: 'Pengenalan & Polisi',
    pdfPages: 'Hal. 6–7',
    docPages: 'm/s 2–3',
    title: 'Seksyen 1–6: Kuasa Preskrib, 6 Elemen Preskripsi Sah, 5 Kategori Tidak Sah & 6 Peranan PF',
    summary:
      'Preskripsi asal wajib disertai gambar pesakit yang disahkan preskriber & disimpan di pusat rawatan. 5 sebab preskripsi tidak sah: pusat tak diiktiraf, salinan pendua, tiada cop nama penuh doktor, tidak lengkap, atau luput tempoh. 6 peranan PF: Perolehan, Pembekalan, Penstoran, Pendispensan, Kaunseling & Penyimpanan Rekod.',
    systemIntegration: [
      'Hub Pesakit Individu memaparkan No. Daftar & No. KP bersama No. Siri Preskripsi, nama preskriber dan semakan tarikh luput secara automatik.',
    ],
    linkedModule: 'patients',
  },
  {
    id: 'bpf-p8-9',
    category: 'Protokol Pendispensan',
    pdfPages: 'Hal. 8–9',
    docPages: 'm/s 4–5',
    title: 'Seksyen 6.2–7.3: KEW.PS-10/11, Penstoran GSP (Tiada Peti Sejuk), Dakwat Merah/Hitam & Tugas PF',
    summary:
      'Hospital/KK guna KEW.PS-10; swasta guna KEW.PS-11 (had stok ≤1 bulan). Simpan suhu bilik di tempat berkunci, dilarang dalam peti sejuk, pesakit dilarang masuk stor. Rekod Psikotropik hari yang sama dengan dakwat merah (masuk) & hitam (keluar); galak pesakit berbual selepas telan & larang bawa bekas sendiri.',
    systemIntegration: [
      'Lejar Psikotropik digital membezakan terimaan (merah) & pendispensan (hitam) dengan baki automatik setiap transaksi.',
    ],
    linkedModule: 'reten',
  },
  {
    id: 'bpf-p10-11',
    category: 'Protokol Pendispensan',
    pdfPages: 'Hal. 10–11',
    docPages: 'm/s 6–7',
    title: 'Seksyen 7.4–13: Komunikasi Preskriber, Stok Naloxone, Syarat Penyeliaan, Dos Gantian & Penyimpanan Rumah',
    summary:
      'Komunikasi proaktif PF–Preskriber direkodkan; stok antidot Inj. Naloxone mesti sentiasa mencukupi (7.9). Seksyen 11 Dos Gantian: muntah, hilang/dicuri, dirampas atau tumpah tidak boleh diganti tanpa preskripsi baharu; dos harian dibekal dalam bekas lutsinar berasingan & disimpan pada suhu bilik berkunci di rumah.',
    systemIntegration: [
      'Pemantau stok ampul Inj. Naloxone di modul Stok & protokol Kecemasan Overdos di Kaunter Pendispensan.',
      'Kalkulator Dos Gantian Termuntah (<15m / 15–30m / >30m) dengan syarat preskripsi baharu.',
    ],
    linkedModule: 'dispensing',
  },
  {
    id: 'bpf-p12-15',
    category: 'SPUB, Rujukan & Kes Khas',
    pdfPages: 'Hal. 12–15',
    docPages: 'm/s 8–11',
    title: 'Seksyen 14–21: 10 Kriteria DBB, Botol Kosong, SPUB_Methadone, Rujukan Pusat Rawatan, Wad & Luar Negara',
    summary:
      '10 kriteria DBB (stabil, tidak ganggu kerja/keluarga, tiada alkohol/psikoaktif, selamat di rumah). Botol kosong wajib dibilas sebelum buang/guna semula. Prosedur SPUB_Methadone dua hala (salinan preskripsi bercop SPUB tanpa pindaan). Rujukan pindah pusat rawatan: WAJIB kekalkan No. Pendaftaran asal pesakit (18.2.2). Protokol bekalan wad (DOT Unit Dose) & luar negara (≤1 minggu DBB, >1 minggu kepekatan asal).',
    systemIntegration: [
      'Penjana Borang SPUB_Methadone & Nota Rujukan CP4/Methadone bersepadu yang mengekalkan No. Daftar & No. KP asal pesakit.',
    ],
    linkedModule: 'patients',
  },
  {
    id: 'bpf-p16-22',
    category: 'Borang Piawai (BR/KEW/SPUB/CP4)',
    pdfPages: 'Hal. 16–22',
    docPages: 'm/s 12–18',
    title: 'Lampiran Borang Piawai: BR1 (Carta Pengubatan), BR2a/b (KEW.PS-10/11), BR3, SPUB_Methadone & CP4',
    summary:
      'BR1 Format II (Asal Farmasi & Pendua Fail Pesakit) menyatukan biodata (No. Daftar/No. KP), preskripsi & grid kehadiran (✓ / TH, Masa, T/T) serta Progress Notes. BR2(a) KEW.PS-10 & BR2(b) KEW.PS-11 untuk pesanan stor; BR3 daftar stok 5mg/ml; SPUB_Methadone & CP4/Methadone untuk kesinambungan rawatan antara fasiliti.',
    systemIntegration: [
      'Paparan digital Carta Pengubatan BR1 & cetakan borang SPUB/CP4 disinkronkan terus daripada Hub Pesakit Individu.',
    ],
    linkedModule: 'patients',
  },
  {
    id: 'bpf-p23-28',
    category: 'Prosedur & Carta Alir (PR1–PR7)',
    pdfPages: 'Hal. 23–28',
    docPages: 'm/s 19–24',
    title: 'PR1–PR3 & CA1–CA3: Terima Stok Pembekal, Bekal FIFO/FEFO (Audit Swasta) & Pesan Stor Hospital',
    summary:
      'PR1/CA1 semak identiti, kualiti, kuantiti, nombor kelompok, tarikh luput & LPO. PR2/CA2 keluarkan stok secara FIFO/FEFO; bagi klinik swasta, bandingkan stok fizikal dengan rekod administrasi di lokasi. PR3/CA3 selaraskan paras fizikal sebelum memesan KEW.PS-10/11 dan rekod terimaan dengan dakwat merah.',
    systemIntegration: [
      'Aliran terimaan stok & semakan fizikal harian (Check & Found) dengan pengesanan perbezaan baki automatik.',
    ],
    linkedModule: 'reten',
  },
  {
    id: 'bpf-p29-33',
    category: 'Prosedur & Carta Alir (PR1–PR7)',
    pdfPages: 'Hal. 29–33',
    docPages: 'm/s 25–29',
    title: 'PR4–PR5 & CA4–CA5: Pendispensan RTG, Protokol Termuntah (<15m/15–30m/>30m) & Pengisian Carta BR1',
    summary:
      'PR4 Langkah 7 menetapkan jadual gantian muntah: <15 minit ganti 100%, 15–30 minit ganti 50%, >30 minit tiada gantian. PR4 Langkah 2 turut mencatat rujukan pencairan 50ml (<25mg) / 100ml (>25mg) berpandukan ujian kestabilan Duopharma. PR5/CA5 mewajibkan tanda (✓)/(TH) harian dan menghubungi preskriber pada ketidakhadiran kali ke-2/ke-3.',
    systemIntegration: [
      'Kalkulator interaktif Protokol Muntah PR4 Langkah 7 di Kaunter Pendispensan dan rekod automatik ✓ / TH ke Carta BR1.',
    ],
    linkedModule: 'dispensing',
  },
  {
    id: 'bpf-p34-37',
    category: 'Prosedur & Carta Alir (PR1–PR7)',
    pdfPages: 'Hal. 34–37',
    docPages: 'm/s 30–33',
    title: 'PR6–PR7 & CA6–CA7: Prosedur Lengkap SPUB_Methadone (Fasiliti Merujuk & Fasiliti Dirujuk)',
    summary:
      'PR6/CA6 (Merujuk): verifikasi preskripsi, salinan bercop SPUB tanpa pindaan, isi SPUB_Methadone & faks/pos. PR7/CA7 (Dirujuk): semak kecukupan stok, sahkan identiti & preskripsi, bekalkan methadone, catat pada salinan & pos semula sebagai maklum balas ke fasiliti asal.',
    systemIntegration: [
      'Senarai semak SPUB dua hala dan pratonton cetak SPUB_Methadone berdasarkan rekod pesakit aktif.',
    ],
    linkedModule: 'patients',
  },
  {
    id: 'bpf-p38-40',
    category: 'Pelabelan & Kestabilan',
    pdfPages: 'Hal. 38–40',
    docPages: 'm/s 34–35 & Kulit Belakang',
    title: 'Label Sirap Methadone Rasmi & Stability Profile Aseptone Syrup 5mg/ml (Duopharma)',
    summary:
      'Format label rasmi (m/s 34): nama, tarikh, masa, dos dibekal (mg), amaran merah "JAUHI DARIPADA KANAK-KANAK", "UBAT TERKAWAL". Bukti kestabilan makmal Duopharma (m/s 35): sirap Aseptone 5mg/ml dicairkan dengan oren kordial + air (50ml & 100ml) stabil selama 7 hari pada suhu bilik (~28°C) dalam botol PP jernih & amber (assay 93.8%–99.0%, pH 3.03–3.12).',
    systemIntegration: [
      'Nota bukti kestabilan 7 hari (suhu bilik ~28°C, botol PP jernih/amber) dipaparkan terus pada panel pencairan & pratonton Label DBB.',
    ],
    linkedModule: 'dispensing',
  },
];

export interface UiBrainstormItem {
  id: string;
  code: string;
  area: string;
  currentFriction: string;
  proposedImprovement: string;
  clinicalImpact: string;
}

export const UI_BRAINSTORM_IDEAS: UiBrainstormItem[] = [
  {
    id: 'ui-hub-sync',
    code: 'UI-01',
    area: 'Hub Sinkronisasi Pesakit Individu (No. KP + No. Daftar)',
    currentFriction:
      'Setiap modul mempunyai senarai carian pesakit berasingan — petugas terpaksa mencari semula pesakit yang sama apabila bertukar dari Kaunter Dispen ke Temujanji atau Makmal.',
    proposedImprovement:
      'Wujudkan Bar Hub Pesakit Global (PatientHubBar) kekal di bahagian atas semua modul pesakit. Rujukan khas No. Kad Pengenalan (tanpa sensitif tanda sempang) dan No. Daftar Methadone menjadi kunci tunggal yang menyinkronkan profil pesakit merentas semua skrin.',
    clinicalImpact:
      'Mengurangkan risiko tersalah pilih pesakit (wrong-patient error) dan menjimatkan 50% masa klik di kaunter sibuk.',
  },
  {
    id: 'ui-clean-layout',
    code: 'UI-02',
    area: 'Susun Atur Ringkas & Bebas Serabut (1-Skrin 1-Fokus)',
    currentFriction:
      'Paparan panel berkembar dengan senarai pesakit di kiri menyempitkan ruang kerja borang klinikal dan menambah beban visual pada skrin komputer klinik 13–14 inci.',
    proposedImprovement:
      'Singkirkan senarai sisi berganda dalam modul Dispen & Profil; gantikan dengan penukar pesakit pantas pada Hub Atas supaya ruang kerja utama mendapat lebar penuh, hierarki tipografi tenang, dan borang tersusun mengikut langkah 1-2-3.',
    clinicalImpact:
      'Paparan lebih lapang, mudah dibaca oleh semua lapisan anggota (MO, PF, PPF, PPP) tanpa keletihan mata.',
  },
  {
    id: 'ui-3click-dispense',
    code: 'UI-03',
    area: 'Aliran Pendispensan 3-Langkah + Protokol Muntah & Label Sedia Cetak',
    currentFriction:
      'Kes khas seperti pesakit tertinggal dos (Jadual 9.7.1), muntah selepas minum (BPF PR4 Langkah 7), atau cetakan Label DBB memerlukan rujukan fail manual berasingan.',
    proposedImprovement:
      'Himpunkan semakan keselamatan automatik, saringan intoksikasi 4 tanda, kalkulator muntah (<15m / 15–30m / >30m), sukatan 5mg/ml + nota kestabilan 7 hari, dan butang cetak Label Lampiran 21 dalam satu kad kerja teratur.',
    clinicalImpact:
      'Memastikan 100% pematuhan SOP KKM 2016 & Garis Panduan BPF tanpa melambatkan barisan pesakit.',
  },
  {
    id: 'ui-unified-forms',
    code: 'UI-04',
    area: 'Kesinambungan Borang Rasmi (BR1, SPUB_Methadone & CP4) Dari Hub Sama',
    currentFriction:
      'Carta Pengubatan BR1 (✓/TH), surat rujukan SPUB sementara, dan Nota Rujukan CP4 sering ditulis semula secara manual dengan risiko kesilapan salinan No. Daftar atau dos.',
    proposedImprovement:
      'Sediakan tab khusus "Carta BR1 & SPUB/CP4" di bawah Hub Pesakit yang menarik secara automatik No. Daftar asal, No. KP, dos semasa, sejarah kehadiran (✓/TH) dan kepatuhan untuk cetakan satu klik.',
    clinicalImpact:
      'Mengekalkan No. Pendaftaran asal apabila pesakit berpindah atau menggunakan SPUB (BPF Seksyen 18.2.2).',
  },
  {
    id: 'ui-pharmacy-safety',
    code: 'UI-05',
    area: 'Kawalan Keselamatan Farmasi Offline (Kunci Kabinet, Naloxone & Backup)',
    currentFriction:
      'Rekod pergerakan kunci kabinet dadah berbahaya dan paras stok antidot Inj. Naloxone terpisah daripada buku daftar psikotropik.',
    proposedImprovement:
      'Satukan Lejar Psikotropik (dakwat merah/hitam), Semakan Check-and-Found harian, Log Pergerakan Kunci, dan penunjuk paras ampul Inj. Naloxone dalam satu modul Reten & Stok yang kemas.',
    clinicalImpact:
      'Klinik sentiasa bersedia menghadapi audit JKN/BPF (Peraturan Racun 1989) walaupun beroperasi 100% offline.',
  },
];

export interface ImplementationPhase {
  phase: string;
  title: string;
  status: 'Dilaksanakan' | 'Teras Aktif';
  deliverables: string[];
  workflowLink: string;
}

export const UI_IMPLEMENTATION_PLAN: ImplementationPhase[] = [
  {
    phase: 'Fasa 1',
    title: 'Teras Hub Sinkronisasi Pesakit (No. KP & No. Daftar)',
    status: 'Dilaksanakan',
    deliverables: [
      'Pencarian pantas universal (No. KP tanpa/dengan sengkang, No. Daftar MTH, Nama).',
      'Bar Hub Pesakit kekal merentas modul Pendispensan, Profil/Temujanji & Makmal/Urin.',
      'Penunjuk status masa nyata (✓ Dispen hari ini, luput preskripsi, amaran HIV/QTc) dan butang lompat modul 1-klik.',
    ],
    workflowLink: 'Menghubungkan Daftar Pesakit → Kaunter Dispen → Susulan MO → Makmal/Urin',
  },
  {
    phase: 'Fasa 2',
    title: 'Penstrukturan Semula UI Ringkas & Enjin Keselamatan BPF + CPG',
    status: 'Dilaksanakan',
    deliverables: [
      'Ruang kerja lebar penuh tanpa panel senarai sisi berulang dalam modul Dispen & Profil.',
      'Integrasi Protokol Termuntah PR4 Langkah 7 (<15m / 15–30m / >30m) & nota kestabilan pencairan 7 hari Duopharma.',
      'Integrasi Carta Pengubatan BR1 (grid ✓/TH) serta penjana borang SPUB_Methadone & CP4/Methadone.',
    ],
    workflowLink: 'Aliran kerja kaunter harian 3 langkah + rujukan antara fasiliti tanpa hilang ID asal',
  },
  {
    phase: 'Fasa 3',
    title: 'Pemantauan Proaktif Makmal, Urin Berkala & Kawalan Farmasi',
    status: 'Dilaksanakan',
    deliverables: [
      'Penapis automatik "Pesakit Hub Aktif" vs "Semua Pesakit" pada jadual Darah/RTK/EKG & Urin 4-Panel.',
      'Polisi non-punitif KKM (5.3 & 6.13) kekal terpampang pada setiap perekodan UDS positif.',
      'Log Pergerakan Kunci Kabinet, kawalan ampul Inj. Naloxone, Check-and-Found & Reten 24A/24B CSV.',
    ],
    workflowLink: 'Tutup jurang pemantauan makmal tahunan, audit psikotropik & reten sebelum 5hb',
  },
  {
    phase: 'Fasa 4',
    title: 'Ketahanan Offline Penuh (PWA), Sandaran & Pengujian Klinikal',
    status: 'Teras Aktif',
    deliverables: [
      'Storan berkembar IndexedDB + LocalStorage dengan Service Worker PWA sedia dipasang di PC/tablet klinik.',
      'Eksport/Import JSON untuk sandaran USB disulitkan & migrasi antara komputer tanpa internet.',
      'Pengujian unit automatik bagi semua formula klinikal (9.7.1, pencairan, muntah, QTc, Lampiran 12, Reten 24A).',
    ],
    workflowLink: 'Operasi 100% stabil di Klinik Kesihatan luar bandar, jeti LKIM & sesi lokap PDRM',
  },
];
