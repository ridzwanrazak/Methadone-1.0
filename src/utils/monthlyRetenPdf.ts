import {jsPDF} from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {MethaCareDatabase} from '../types/methadone';
import {
  buildMonthlySummaryReport,
  buildPsychotropicStockReport,
  type MonthlySummaryReport,
  type PsychotropicStockReport,
} from './reportGenerators';

export interface MonthlyRetenPdfOptions {
  yearMonth: string;
  generatedDateIso: string;
  preparedBy?: string;
  checkedBy?: string;
  approvedBy?: string;
}

export interface MonthlyRetenPdfResult {
  doc: jsPDF;
  filename: string;
  report: MonthlySummaryReport;
  stockReport: PsychotropicStockReport;
}

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: {
    finalY: number;
  };
};

export function sanitizePdfText(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/[−–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"');
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const finalY = (doc as JsPdfWithAutoTable).lastAutoTable?.finalY;
  return typeof finalY === 'number' ? finalY : fallbackY;
}

export function buildMonthlyRetenPdfFilename(yearMonth: string): string {
  const safeMonth = yearMonth.replace(/[^0-9-]/g, '') || 'bulanan';
  return `Ringkasan_Reten_Bulanan_KKM_${safeMonth}.pdf`;
}

export function createMonthlyRetenPdfDocument(
  db: MethaCareDatabase,
  options: MonthlyRetenPdfOptions
): MonthlyRetenPdfResult {
  const report = buildMonthlySummaryReport(db, options.yearMonth);
  const stockReport = buildPsychotropicStockReport(db, options.yearMonth);
  const filename = buildMonthlyRetenPdfFilename(options.yearMonth);

  const preparedBy = sanitizePdfText(options.preparedBy?.trim() || db.clinic.activeOfficer);
  const checkedBy = sanitizePdfText(options.checkedBy?.trim() || db.clinic.activeWitness);
  const approvedBy = sanitizePdfText(
    options.approvedBy?.trim() ||
      db.patients[0]?.prescriberName ||
      'Pegawai Perubatan (MO / FMS)'
  );

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  const docRefNumber = `RTG/24AB/${options.yearMonth.replace('-', '')}`;

  const ensureSpace = (currentY: number, requiredHeight: number): number => {
    if (currentY + requiredHeight > pageHeight - 20) {
      doc.addPage();
      return 16;
    }
    return currentY;
  };

  let y = 15;

  // Official KKM Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text('KEMENTERIAN KESIHATAN MALAYSIA', marginX, y);

  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text('KKM / RTG / LAMPIRAN 24A & 24B', pageWidth - marginX, y, {align: 'right'});

  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Program Rawatan Terapi Gantian (RTG) Methadone - Bahagian Kawalan Penyakit & Farmasi',
    marginX,
    y
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(`No. Ruj: ${docRefNumber}`, pageWidth - marginX, y, {align: 'right'});

  y += 6.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(15, 23, 42);
  doc.text('RINGKASAN RETEN BULANAN KLINIK - PROGRAM METHADONE', marginX, y);

  y += 3.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(marginX, y, pageWidth - marginX, y);

  // Facility Metadata Box
  y += 3;
  autoTable(doc, {
    startY: y,
    margin: {left: marginX, right: marginX},
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.4,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    body: [
      [
        {content: 'Fasiliti Kesihatan', styles: {fillColor: [248, 250, 252], fontStyle: 'bold', cellWidth: 34}},
        {content: sanitizePdfText(db.clinic.facilityName), styles: {cellWidth: 67}},
        {content: 'Tempoh Laporan', styles: {fillColor: [248, 250, 252], fontStyle: 'bold', cellWidth: 32}},
        {content: sanitizePdfText(report.monthLabel), styles: {fontStyle: 'bold', cellWidth: 49}},
      ],
      [
        {content: 'Daerah / Negeri', styles: {fillColor: [248, 250, 252], fontStyle: 'bold'}},
        {content: sanitizePdfText(`${db.clinic.district}, ${db.clinic.state}`)},
        {content: 'Tarikh Dijana', styles: {fillColor: [248, 250, 252], fontStyle: 'bold'}},
        {content: sanitizePdfText(options.generatedDateIso), styles: {font: 'courier'}},
      ],
    ],
  });

  y = getLastTableY(doc, y + 14) + 6;

  // Section A: Lampiran 24A
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('A. Ringkasan Bilangan Pesakit & Kadar Retensi (Lampiran 24A)', marginX, y);
  y += 1.5;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 3;

  // 4-Column KPI Summary Strip
  const boxHeight = 19;
  const colWidth = contentWidth / 4;
  const kpiCards = [
    {
      label: 'Kumulatif Berdaftar',
      value: String(report.reten24A.totalRegistered),
      sub: `L: ${report.reten24A.maleCount} | P: ${report.reten24A.femaleCount}`,
      highlight: false,
    },
    {
      label: 'Pesakit Aktif',
      value: String(report.reten24A.aktif),
      sub: `Baharu bulan ini: ${report.newRegistrationsInMonth.length}`,
      highlight: false,
    },
    {
      label: 'Cicir (> 3 Bulan)',
      value: String(report.reten24A.cicir),
      sub: 'Tiada hadir >= 90 hari',
      highlight: false,
    },
    {
      label: 'Kadar Retensi Rasmi',
      value: `${report.reten24A.retentionRatePercent}%`,
      sub: `${report.reten24A.aktif} / ${report.reten24A.denominator} x 100`,
      highlight: true,
    },
  ];

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  kpiCards.forEach((card, idx) => {
    const x = marginX + idx * colWidth;
    if (card.highlight) {
      doc.setFillColor(240, 253, 250);
      doc.rect(x, y, colWidth, boxHeight, 'FD');
    } else {
      doc.setFillColor(255, 255, 255);
      doc.rect(x, y, colWidth, boxHeight, 'FD');
    }
    doc.setFont('helvetica', card.highlight ? 'bold' : 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(card.label, x + 2.5, y + 4.8);

    doc.setFont('courier', 'bold');
    doc.setFontSize(13);
    if (card.highlight) {
      doc.setTextColor(15, 118, 110);
    } else {
      doc.setTextColor(15, 23, 42);
    }
    doc.text(card.value, x + 2.5, y + 11.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(card.sub, x + 2.5, y + 16.5);
  });

  y += boxHeight + 4;

  // Side-by-side breakdown tables: Sumber Rujukan + Status & Mobiliti
  const halfWidth = (contentWidth - 4) / 2;
  const tableStartY = y;

  autoTable(doc, {
    startY: tableStartY,
    margin: {left: marginX, right: marginX + halfWidth + 4},
    tableWidth: halfWidth,
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [51, 65, 85],
      fontStyle: 'bold',
      fontSize: 8,
    },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    columnStyles: {
      1: {halign: 'right', font: 'courier', fontStyle: 'bold', cellWidth: 20},
    },
    head: [['Sumber Rujukan', 'Bil.']],
    body: Object.entries(report.reten24A.byReferral).map(([src, count]) => [
      sanitizePdfText(src),
      String(count),
    ]),
  });
  const leftEndY = getLastTableY(doc, tableStartY + 30);

  autoTable(doc, {
    startY: tableStartY,
    margin: {left: marginX + halfWidth + 4, right: marginX},
    tableWidth: halfWidth,
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [51, 65, 85],
      fontStyle: 'bold',
      fontSize: 8,
    },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    columnStyles: {
      1: {halign: 'right', font: 'courier', fontStyle: 'bold', cellWidth: 22},
    },
    head: [['Status & Mobiliti Pesakit', 'Bil.']],
    body: [
      ['Aktif Dalam Rawatan', String(report.reten24A.aktif)],
      ['Cicir (>= 3 Bulan Berturut)', String(report.reten24A.cicir)],
      [
        'Berhenti / Diberhentikan',
        String(report.reten24A.berhenti + report.reten24A.diberhentikan),
      ],
      ['Meninggal Dunia', String(report.reten24A.mati)],
      [
        'Pindah Masuk (TI) / Keluar (TO)',
        `${report.reten24A.transferIn} / ${report.reten24A.transferOut}`,
      ],
    ],
  });
  const rightEndY = getLastTableY(doc, tableStartY + 30);

  y = Math.max(leftEndY, rightEndY) + 3.5;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.4);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Formula Retensi KKM: Aktif / (Kumulatif - Berhenti - Diberhentikan - Mati - TO + TI + Daftar Semula) x 100.',
    marginX,
    y
  );

  y += 6;
  y = ensureSpace(y, 34);

  // Section B: Ringkasan Aktiviti Pendispensan & Ujian Klinikal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    sanitizePdfText(`B. Ringkasan Aktiviti Pendispensan & Ujian Klinikal (${report.monthLabel})`),
    marginX,
    y
  );
  y += 1.5;
  doc.setDrawColor(203, 213, 225);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: {left: marginX, right: marginX},
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [51, 65, 85],
      fontStyle: 'bold',
      fontSize: 7.8,
    },
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      cellPadding: 2.3,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    columnStyles: {
      0: {font: 'courier', fontStyle: 'bold'},
      1: {halign: 'right', font: 'courier'},
      2: {halign: 'right', font: 'courier'},
      3: {halign: 'right', font: 'courier', fontStyle: 'bold'},
      4: {halign: 'right', font: 'courier', fontStyle: 'bold'},
      5: {halign: 'right', font: 'courier'},
    },
    head: [
      [
        'Sesi Dispen',
        'Pesakit Unik',
        'DOT / DBB / Split / TH',
        'Jumlah Dos (mg)',
        'Isipadu Sirap (ml)',
        'Urin (+ve) / Darah',
      ],
    ],
    body: [
      [
        `${report.dispensingCount} sesi`,
        String(report.uniquePatientsDispensed),
        `${report.dotCount} / ${report.dbbCount} / ${report.splitDoseCount} / ${report.heldCount}`,
        `${report.totalDispensedMg} mg`,
        `${report.totalSyrupMl} ml`,
        `${report.urineTestsInMonth} (${report.urinePositiveInMonth}) / ${report.bloodTestsInMonth}`,
      ],
    ],
  });

  y = getLastTableY(doc, y + 14) + 4;

  // Optional New Registrations table in month
  if (report.newRegistrationsInMonth.length > 0) {
    y = ensureSpace(y, 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(30, 41, 59);
    doc.text(
      sanitizePdfText(`Pendaftaran Pesakit Baharu Dalam Bulan ${report.monthLabel}:`),
      marginX,
      y
    );
    y += 2;

    autoTable(doc, {
      startY: y,
      margin: {left: marginX, right: marginX},
      theme: 'grid',
      headStyles: {
        fillColor: [248, 250, 252],
        textColor: [51, 65, 85],
        fontStyle: 'bold',
        fontSize: 7.7,
      },
      styles: {
        font: 'helvetica',
        fontSize: 7.8,
        cellPadding: 1.9,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: 0.25,
      },
      columnStyles: {
        0: {font: 'courier', cellWidth: 28},
        2: {font: 'courier', cellWidth: 24},
        4: {halign: 'right', font: 'courier', cellWidth: 20},
      },
      head: [['No. Daftar', 'Nama Pesakit & No. KP', 'Tarikh Daftar', 'Rujukan', 'Dos Awal']],
      body: report.newRegistrationsInMonth.map((pt) => [
        sanitizePdfText(pt.methadoneId),
        sanitizePdfText(`${pt.name} (${pt.icNumber})`),
        sanitizePdfText(pt.registrationDate),
        sanitizePdfText(pt.referralSource),
        `${pt.currentDoseMg} mg`,
      ]),
    });
    y = getLastTableY(doc, y + 14) + 5;
  } else {
    y += 2;
  }

  // Section C: Lampiran 24B
  y = ensureSpace(y, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('C. Status Penyakit Berjangkit Pesakit Berdaftar (Lampiran 24B)', marginX, y);
  y += 1.5;
  doc.setDrawColor(203, 213, 225);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: {left: marginX, right: marginX},
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [51, 65, 85],
      fontStyle: 'bold',
      fontSize: 7.8,
      halign: 'center',
    },
    styles: {
      font: 'courier',
      fontStyle: 'bold',
      fontSize: 10.5,
      halign: 'center',
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    head: [
      [
        'HIV Sahaja',
        'Hepatitis B (Ag +ve)',
        'Hepatitis C (Ab +ve)',
        'Ko-Infeksi HIV + Hep B',
        'Ko-Infeksi HIV + Hep C',
      ],
    ],
    body: [
      [
        String(report.reten24B.hivOnly),
        String(report.reten24B.hepBOnly),
        String(report.reten24B.hepCOnly),
        String(report.reten24B.coInfectionHivHepB),
        String(report.reten24B.coInfectionHivHepC),
      ],
    ],
  });

  y = getLastTableY(doc, y + 16) + 5.5;

  // Section D: Ringkasan Baki Stok Sirap Methadone & Naloxone
  y = ensureSpace(y, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('D. Ringkasan Stok Sirap Methadone (5 mg/ml) & Antidot Klinik', marginX, y);
  y += 1.5;
  doc.setDrawColor(203, 213, 225);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: {left: marginX, right: marginX},
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [51, 65, 85],
      fontStyle: 'bold',
      fontSize: 7.8,
      halign: 'right',
    },
    styles: {
      font: 'courier',
      fontSize: 8.5,
      halign: 'right',
      cellPadding: 2.3,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    head: [
      [
        'Baki Awal (ml)',
        'Terimaan (+ml)',
        'Didispen (-ml)',
        'Baki Akhir (ml)',
        'Semakan Fizikal',
        'Naloxone (Ampul)',
      ],
    ],
    body: [
      [
        `${stockReport.openingBalanceMl}`,
        `+${stockReport.totalReceivedMl}`,
        `-${stockReport.totalDispensedMl}`,
        `${stockReport.closingBalanceMl}`,
        stockReport.lastCheckPhysicalMl !== null
          ? `${stockReport.lastCheckPhysicalMl} ml (${stockReport.lastCheckDate ?? '-'})`
          : 'Belum direkod',
        `${stockReport.naloxoneAmpoules}`,
      ],
    ],
  });

  y = getLastTableY(doc, y + 14) + 8;

  // Official 3-Column Wet-Ink Signature & Rubber Stamp Block
  y = ensureSpace(y, 38);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  const sigCols = [
    {role: 'Disediakan oleh:', name: preparedBy},
    {role: 'Disemak oleh:', name: checkedBy},
    {role: 'Disahkan oleh / Cop Rasmi:', name: approvedBy},
  ];
  const sigColWidth = (contentWidth - 12) / 3;

  sigCols.forEach((sig, idx) => {
    const x = marginX + idx * (sigColWidth + 6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(sig.role, x, y);

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.35);
    doc.line(x, y + 16, x + sigColWidth, y + 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    const wrappedName = doc.splitTextToSize(sig.name, sigColWidth);
    doc.text(wrappedName, x, y + 20.5);

    const nameOffset = wrappedName.length * 3.8;
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Tarikh: _______________', x, y + 20.5 + nameOffset + 1);
  });

  // Page footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    const footerY = pageHeight - 10;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, footerY - 3.5, pageWidth - marginX, footerY - 3.5);

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Dokumen Rasmi Rekod Klinikal - Simpan dalam Fail Keras Klinik',
      marginX,
      footerY
    );
    doc.text(
      `Tarikh Cetakan: ${options.generatedDateIso} | ${docRefNumber} | Muka surat ${i}/${totalPages}`,
      pageWidth - marginX,
      footerY,
      {align: 'right'}
    );
  }

  return {
    doc,
    filename,
    report,
    stockReport,
  };
}

export function exportMonthlyRetenPdf(
  db: MethaCareDatabase,
  options: MonthlyRetenPdfOptions
): {filename: string; report: MonthlySummaryReport} {
  const {doc, filename, report} = createMonthlyRetenPdfDocument(db, options);
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return {filename, report};
}
