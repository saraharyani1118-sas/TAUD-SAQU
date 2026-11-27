import { jsPDF } from 'jspdf';
import {
  Activity,
  ActivityPhoto,
  Attendance,
  IqraProgress,
  QuranMemorization,
  Student,
  TARBIYYAH_SCALE_LABELS,
  TarbiyyahAssessment,
} from '../types';
import { formatDateId } from './formatters';

export interface ReportPdfPayload {
  student: Student;
  periodLabel: string;
  startDate: string;
  endDate: string;
  quranList: QuranMemorization[];
  iqraList: IqraProgress[];
  tarbiyyahList: TarbiyyahAssessment[];
  activities: Activity[];
  photos: ActivityPhoto[];
  attendance: Attendance[];
  teacherEvaluation: string;
  homeRecommendation: string;
}

export function downloadDevelopmentReportPdf(payload: ReportPdfPayload): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(12);
    doc.setFillColor(220, 236, 226);
    doc.roundedRect(margin, y, contentWidth, 8, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(70, 83, 74);
    doc.text(title, margin + 3, y + 5.5);
    y += 11;
  };

  const addWrappedText = (text: string, fontSize = 9.5, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(70, 83, 74);
    const lines = doc.splitTextToSize(text || '-', contentWidth - indent);
    for (const line of lines) {
      ensureSpace(5);
      doc.text(line, margin + indent, y);
      y += 4.8;
    }
  };

  // Header
  doc.setFillColor(255, 248, 236);
  doc.roundedRect(margin, 12, contentWidth, 24, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(70, 83, 74);
  doc.text('TAUD SAQU ANNAHL', margin + 5, 21);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Laporan Perkembangan Anak (Santri)', margin + 5, 27);
  doc.setFontSize(8.5);
  doc.text(
    `Periode: ${payload.periodLabel} (${formatDateId(payload.startDate)} - ${formatDateId(payload.endDate)})`,
    margin + 5,
    32.5
  );
  y = 42;

  // 1. Identitas Santri
  addSectionTitle('1. Identitas Santri');
  addWrappedText(`Nama Lengkap: ${payload.student.fullName} (${payload.student.nickname})`);
  addWrappedText(`Kelas / Kelompok: ${payload.student.className}  |  Jenis Kelamin: ${payload.student.gender}`);
  addWrappedText(`Tempat, Tanggal Lahir: ${payload.student.birthPlace}, ${formatDateId(payload.student.birthDate)}`);
  addWrappedText(`Orang Tua / Wali: Ayah ${payload.student.fatherName} & Ibu ${payload.student.motherName}`);
  y += 3;

  // 2. Ringkasan Hafalan Surat
  addSectionTitle('2. Ringkasan Hafalan Surat Al-Qur\'an');
  if (payload.quranList.length === 0) {
    addWrappedText('Belum ada catatan hafalan surat pada periode ini.');
  } else {
    payload.quranList.forEach((q, idx) => {
      const pct = Math.round((q.memorizedAyah / Math.max(1, q.totalAyah)) * 100);
      addWrappedText(
        `${idx + 1}. QS. ${q.surahName} (${q.memorizedAyah}/${q.totalAyah} ayat - ${pct}%) | Status: ${q.status}`,
        9.5
      );
      if (q.teacherNote) {
        addWrappedText(`Catatan: ${q.teacherNote}`, 8.8, 4);
      }
    });
  }
  y += 3;

  // 3. Perkembangan Iqra
  addSectionTitle('3. Perkembangan Membaca Iqra');
  if (payload.iqraList.length === 0) {
    addWrappedText('Belum ada catatan perkembangan Iqra pada periode ini.');
  } else {
    payload.iqraList.forEach((iq, idx) => {
      addWrappedText(
        `${idx + 1}. Iqra Jilid ${iq.volume} - Halaman ${iq.currentPage}/${iq.totalVolumePages} (Dikuasai: hal. ${iq.lastMasteredPage}) | ${iq.status}`,
        9.5
      );
      addWrappedText(`Materi: ${iq.material}. Catatan: ${iq.teacherNote || '-'}`, 8.8, 4);
    });
  }
  y += 3;

  // 4. Penilaian Tarbiyyah
  addSectionTitle('4. Penilaian Tarbiyyah & Pembiasaan Islami');
  if (payload.tarbiyyahList.length === 0) {
    addWrappedText('Belum ada penilaian tarbiyyah pada periode ini.');
  } else {
    const latest = payload.tarbiyyahList[0];
    addWrappedText(`Periode Penilaian: ${latest.periodLabel} (${formatDateId(latest.assessmentDate)}) | Rata-rata: ${latest.averageScore.toFixed(1)} / 4.0`);
    latest.indicators.forEach((ind) => {
      addWrappedText(
        `- ${ind.label}: ${TARBIYYAH_SCALE_LABELS[ind.score]} (${ind.score}/4)${ind.note ? ` — ${ind.note}` : ''}`,
        9,
        2
      );
    });
  }
  y += 3;

  // 5. Aktivitas Sensorik & Motorik
  addSectionTitle('5. Aktivitas Sensorik & Motorik');
  if (payload.activities.length === 0) {
    addWrappedText('Belum ada dokumentasi aktivitas sensorik dan motorik pada periode ini.');
  } else {
    payload.activities.forEach((act, idx) => {
      addWrappedText(
        `${idx + 1}. ${act.title} [${act.category}] (${formatDateId(act.activityDate)})`,
        9.5
      );
      addWrappedText(`Pengamatan: ${act.observation}`, 8.8, 4);
    });
  }
  y += 3;

  // 6. Rekap Kehadiran & Dokumentasi Foto
  addSectionTitle('6. Rekap Kehadiran & Dokumentasi Foto');
  const hadir = payload.attendance.filter((a) => a.status === 'Hadir').length;
  const izin = payload.attendance.filter((a) => a.status === 'Izin').length;
  const sakit = payload.attendance.filter((a) => a.status === 'Sakit').length;
  const alpa = payload.attendance.filter((a) => a.status === 'Alpa').length;
  addWrappedText(
    `Total Rekaman Absensi: ${payload.attendance.length} hari (Hadir: ${hadir}, Izin: ${izin}, Sakit: ${sakit}, Alpa: ${alpa})`
  );
  addWrappedText(`Total Foto Dokumentasi Tersimpan: ${payload.photos.length} foto kegiatan.`);
  y += 3;

  // 7. Catatan Pengajar
  addSectionTitle('7. Catatan Evaluasi Pengajar');
  addWrappedText(payload.teacherEvaluation || 'Ananda menunjukkan semangat belajar yang baik di kelas.');
  y += 3;

  // 8. Rekomendasi Latihan di Rumah
  addSectionTitle('8. Rekomendasi Latihan di Rumah');
  addWrappedText(payload.homeRecommendation || 'Mohon ayah dan bunda mendampingi murojaah surat pendek 10 menit setiap hari.');

  const safeName = payload.student.nickname.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Laporan_Perkembangan_${safeName}_${payload.endDate}.pdf`);
}
