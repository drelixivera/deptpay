import type { Submission } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const LAUTECH = 'LAUTECH';

export async function exportSubmissionsToPDF(
  submissions: Submission[],
  campaignTitle: string,
  className: string,
): Promise<{ ok: true; count: number } | { ok: false; reason: string }> {
  if (!submissions || submissions.length === 0) {
    return { ok: false, reason: 'No approved submissions to export.' };
  }

  // Sort by Matric Number
  const sorted = [...submissions].sort((a, b) =>
    a.matric_number.localeCompare(b.matric_number, undefined, {
      numeric: true,
      sensitivity: 'base',
    }),
  );

  const exportDate = new Date().toLocaleString('en-GB');

  // Initialize PDF (A4 size, portrait)
  const doc = new jsPDF();

  // ---- Header Block ----
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`${LAUTECH} - ${className}`, 14, 18);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Official Payment List', 14, 25);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Item: ${campaignTitle}`, 14, 32);
  doc.text(`Exported: ${exportDate}`, 14, 38);
  doc.text(`Total approved: ${sorted.length}`, 14, 44);

  // ---- Prepare Table Data (Only S/N, Matric, and Name) ----
  const tableData = sorted.map((sub, index) => [
    index + 1, // S/N
    sub.matric_number,
    sub.full_name,
  ]);

  // ---- Generate Table ----
  autoTable(doc, {
    startY: 50, // Start table below the header text
    head: [['S/N', 'Matric Number', 'Full Name']],
    body: tableData,
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 4 },
    headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold' }, // Emerald Green header
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 20 }, // S/N
      1: { cellWidth: 50 }, // Matric
      2: { cellWidth: 'auto' }, // Name (takes remaining space)
    },
    // No foot (Total) row.
  });

  // ---- Signature Block ----
type DocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };
let finalY = (doc as DocWithTable).lastAutoTable?.finalY || 50;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (pageHeight - finalY < 40) {
    doc.addPage();
    finalY = 20;
  }

  const sigY = finalY + 15;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Class Rep: ______________  Date: ________', 14, sigY);
  doc.text('Received by (HOD/Lecturer): ______________  Date: ________', 14, sigY + 10);

  // ---- Footer: Page X of Y ----
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' },
    );
  }

  // ---- Save File ----
  const safeFilename = `${campaignTitle.replace(/[^a-zA-Z0-9]/g, '_')}_Official_List.pdf`;
  doc.save(safeFilename);

  return { ok: true, count: sorted.length };
}