import React, { useMemo, useState } from 'react';
import { Download, FileBarChart, Plus, Printer, Trash2, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { deleteMonthlyReport, saveMonthlyReport } from '../services/firestoreService';
import {
  MonthlyReport,
  ReportPeriodType,
  TARBIYYAH_SCALE_LABELS,
} from '../types';
import {
  currentMonthKey,
  formatDateId,
  formatShortDateId,
  monthKeyToLabel,
  todayIsoDate,
} from '../utils/formatters';
import { downloadDevelopmentReportPdf } from '../utils/pdfReport';
import { ConfirmModal } from '../components/ConfirmModal';
import { SafeImage } from '../components/SafeImage';

export function ParentReportPage({
  selectedStudentId,
  onSelectStudent,
}: {
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
}) {
  const { activeRole, appUser } = useAuth();
  const {
    scopedStudents,
    scopedQuran,
    scopedIqra,
    scopedTarbiyyah,
    scopedActivities,
    scopedPhotos,
    scopedAttendance,
    scopedReports,
  } = useAppData();
  const { showToast } = useToast();

  const canCreateReport = activeRole === 'admin' || activeRole === 'teacher';
  const student =
    scopedStudents.find((s) => s.id === selectedStudentId) || scopedStudents[0] || null;

  const [periodType, setPeriodType] = useState<ReportPeriodType>('Bulanan');
  const [startDate, setStartDate] = useState(`${currentMonthKey()}-01`);
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MonthlyReport | null>(null);
  const [saving, setSaving] = useState(false);

  // Teacher / Admin save report state
  const [periodLabel, setPeriodLabel] = useState(monthKeyToLabel(currentMonthKey()));
  const [teacherEvaluation, setTeacherEvaluation] = useState('');
  const [homeRecommendation, setHomeRecommendation] = useState('');

  const handlePeriodSwitch = (type: ReportPeriodType) => {
    setPeriodType(type);
    const today = new Date();
    const end = today.toISOString().slice(0, 10);
    if (type === 'Mingguan') {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 7);
      setStartDate(weekAgo.toISOString().slice(0, 10));
      setEndDate(end);
    } else if (type === 'Bulanan') {
      setStartDate(`${currentMonthKey()}-01`);
      setEndDate(end);
    }
  };

  const reportData = useMemo(() => {
    if (!student) return null;

    const quran = scopedQuran.filter((q) => q.studentId === student.id);
    const iqra = scopedIqra
      .filter((iq) => iq.studentId === student.id)
      .sort((a, b) => b.learningDate.localeCompare(a.learningDate));
    const tarbiyyah = scopedTarbiyyah
      .filter((t) => t.studentId === student.id)
      .sort((a, b) => b.assessmentDate.localeCompare(a.assessmentDate));
    const activities = scopedActivities
      .filter(
        (a) =>
          a.studentId === student.id &&
          a.activityDate >= startDate &&
          a.activityDate <= endDate
      )
      .sort((a, b) => b.activityDate.localeCompare(a.activityDate));
    const photos = scopedPhotos.filter(
      (p) =>
        p.studentId === student.id &&
        p.activityDate >= startDate &&
        p.activityDate <= endDate
    );
    const attendance = scopedAttendance.filter(
      (a) => a.studentId === student.id && a.date >= startDate && a.date <= endDate
    );
    const savedHistory = scopedReports
      .filter((r) => r.studentId === student.id)
      .sort((a, b) => b.endDate.localeCompare(a.endDate));

    const latestSaved = savedHistory[0];

    return {
      quran,
      iqra,
      tarbiyyah,
      activities,
      photos,
      attendance,
      savedHistory,
      teacherEvaluation:
        latestSaved?.teacherEvaluation ||
        tarbiyyah[0]?.summaryNote ||
        'Ananda menunjukkan perkembangan hafalan, adab, dan semangat bermain yang sangat positif di kelas.',
      homeRecommendation:
        latestSaved?.homeRecommendation ||
        'Mohon Ayah & Bunda mendampingi ananda mengulang hafalan surat pendek 10 menit setiap hari serta membiasakan doa harian.',
    };
  }, [
    student,
    scopedQuran,
    scopedIqra,
    scopedTarbiyyah,
    scopedActivities,
    scopedPhotos,
    scopedAttendance,
    scopedReports,
    startDate,
    endDate,
  ]);

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setSaving(true);
    try {
      await saveMonthlyReport({
        studentId: student.id,
        studentName: student.fullName,
        teacherUid: student.teacherUid || '',
        teacherEmail: student.teacherEmail,
        parentUid: student.parentUid || '',
        parentEmail: student.parentEmail,
        periodType,
        periodLabel,
        startDate,
        endDate,
        teacherEvaluation,
        homeRecommendation,
        createdBy: appUser?.displayName || 'Ustadzah',
      });
      showToast('Laporan perkembangan berhasil disimpan & dikirim ke orang tua.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan laporan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReport = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteMonthlyReport(deleteTarget.id);
      showToast('Arsip laporan dihapus.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus laporan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!student || !reportData) {
    return (
      <div className="pastel-card p-8 text-center text-sm text-[#6C7A70]">
        Belum ada data santri yang tersedia untuk dibuatkan laporan.
      </div>
    );
  }

  const activePeriodLabel =
    periodType === 'Bulanan'
      ? monthKeyToLabel(startDate.slice(0, 7))
      : periodType === 'Mingguan'
        ? 'Laporan Mingguan'
        : 'Rentang Tanggal Pilihan';

  return (
    <div className="space-y-6">
      {/* Controls Bar (hidden on print) */}
      <div className="no-print pastel-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#DCECE2] text-[#2F3B33] flex items-center justify-center shrink-0">
              <FileBarChart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#46534A]">
                Laporan Perkembangan Anak
              </h2>
              <p className="text-xs text-[#6C7A70]">
                Pilih periode mingguan, bulanan, atau rentang tanggal lalu cetak / unduh PDF
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={student.id}
              onChange={(e) => onSelectStudent(e.target.value)}
              aria-label="Pilih santri"
              className="px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-bold text-[#46534A]"
            >
              {scopedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </select>

            {canCreateReport && (
              <button
                type="button"
                onClick={() => {
                  setPeriodLabel(activePeriodLabel);
                  setTeacherEvaluation(reportData.teacherEvaluation);
                  setHomeRecommendation(reportData.homeRecommendation);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF8EC] border border-[#EFE3CB] text-xs font-bold text-[#46534A]"
              >
                <Plus className="w-4 h-4" />
                Simpan Arsip Laporan
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DCEAF4] text-[#2F3E4A] text-xs font-bold"
            >
              <Printer className="w-4 h-4" />
              Cetak
            </button>

            <button
              type="button"
              onClick={() =>
                downloadDevelopmentReportPdf({
                  student,
                  periodLabel: activePeriodLabel,
                  startDate,
                  endDate,
                  quranList: reportData.quran,
                  iqraList: reportData.iqra,
                  tarbiyyahList: reportData.tarbiyyah,
                  activities: reportData.activities,
                  photos: reportData.photos,
                  attendance: reportData.attendance,
                  teacherEvaluation: reportData.teacherEvaluation,
                  homeRecommendation: reportData.homeRecommendation,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
        </div>

        {/* Period Picker */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EEF2EC]">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAFAF6] border border-[#E7ECE5]">
            {(['Mingguan', 'Bulanan', 'Rentang Tanggal'] as ReportPeriodType[]).map((pt) => (
              <button
                key={pt}
                type="button"
                onClick={() => handlePeriodSwitch(pt)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  periodType === pt ? 'bg-[#DCECE2] text-[#2F3B33]' : 'text-[#6C7A70]'
                }`}
              >
                {pt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPeriodType('Rentang Tanggal');
                setStartDate(e.target.value);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6]"
            />
            <span className="text-[#6C7A70]">s.d.</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPeriodType('Rentang Tanggal');
                setEndDate(e.target.value);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6]"
            />
          </div>
        </div>
      </div>

      {/* Printable Report Sheet (8 Structured Sections) */}
      <article className="print-only-area pastel-card p-6 sm:p-8 space-y-6 bg-white">
        {/* Kop Laporan */}
        <header className="p-5 rounded-2xl bg-[#FFF8EC] border border-[#EFE3CB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <SafeImage
              src="/src/assets/images/school_emblem_annahl_1795790414962.jpg"
              alt="Logo TAUD SAQU ANNAHL"
              fallbackText="AN"
              className="w-12 h-12 rounded-2xl object-cover border border-white"
            />
            <div>
              <h2 className="text-lg font-bold text-[#46534A]">TAUD SAQU ANNAHL</h2>
              <p className="text-xs text-[#6C7A70]">Laporan Perkembangan Anak (Santri)</p>
            </div>
          </div>
          <div className="text-xs text-[#46534A] sm:text-right">
            <p className="font-bold">{activePeriodLabel}</p>
            <p className="text-[#6C7A70] tabular-nums">
              {formatDateId(startDate)} – {formatDateId(endDate)}
            </p>
          </div>
        </header>

        {/* 1. Identitas Santri */}
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-[#46534A] px-3 py-1.5 rounded-xl bg-[#DCECE2]/60">
            1. Identitas Santri
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs px-2 pt-1">
            <p>
              <span className="text-[#6C7A70]">Nama Lengkap: </span>
              <strong>{student.fullName}</strong> ({student.nickname})
            </p>
            <p>
              <span className="text-[#6C7A70]">Kelas / Kelompok: </span>
              <strong>{student.className}</strong>
            </p>
            <p>
              <span className="text-[#6C7A70]">Tempat, Tanggal Lahir: </span>
              <strong>
                {student.birthPlace}, {formatDateId(student.birthDate)}
              </strong>
            </p>
            <p>
              <span className="text-[#6C7A70]">Orang Tua / Wali: </span>
              <strong>
                Ayah {student.fatherName} &amp; Ibu {student.motherName}
              </strong>
            </p>
          </div>
        </section>

        {/* 2. Ringkasan Hafalan Surat */}
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-[#46534A] px-3 py-1.5 rounded-xl bg-[#DCECE2]/60">
            2. Ringkasan Hafalan Surat Al-Qur&apos;an
          </h3>
          {reportData.quran.length === 0 ? (
            <p className="text-xs text-[#6C7A70] px-2">Belum ada catatan hafalan surat.</p>
          ) : (
            <div className="space-y-2 px-2">
              {reportData.quran.map((q) => {
                const pct = Math.round((q.memorizedAyah / Math.max(1, q.totalAyah)) * 100);
                return (
                  <div
                    key={q.id}
                    className="p-3 rounded-xl bg-[#FAFAF6] border border-[#EEF2EC] text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-[#46534A]">
                      <span>
                        QS. {q.surahName} ({q.memorizedAyah}/{q.totalAyah} ayat · {pct}%)
                      </span>
                      <span className="text-[#537A5C]">{q.status}</span>
                    </div>
                    {q.teacherNote && (
                      <p className="text-[#6C7A70] mt-1">Catatan: {q.teacherNote}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Perkembangan Iqra */}
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-[#46534A] px-3 py-1.5 rounded-xl bg-[#DCEAF4]/70">
            3. Perkembangan Membaca Iqra
          </h3>
          {reportData.iqra.length === 0 ? (
            <p className="text-xs text-[#6C7A70] px-2">Belum ada catatan Iqra.</p>
          ) : (
            <div className="space-y-2 px-2">
              {reportData.iqra.slice(0, 3).map((iq) => (
                <div
                  key={iq.id}
                  className="p-3 rounded-xl bg-[#FAFAF6] border border-[#EEF2EC] text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-[#46534A]">
                    <span>
                      Iqra Jilid {iq.volume} · Halaman {iq.currentPage}/{iq.totalVolumePages} (Dikuasai
                      hal. {iq.lastMasteredPage})
                    </span>
                    <span className="text-[#43647D]">{iq.status}</span>
                  </div>
                  <p className="text-[#6C7A70] mt-1">
                    Materi: {iq.material}. {iq.teacherNote}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Penilaian Tarbiyyah */}
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-[#46534A] px-3 py-1.5 rounded-xl bg-[#E7E1F2]/70">
            4. Penilaian Tarbiyyah &amp; Pembiasaan Islami
          </h3>
          {reportData.tarbiyyah.length === 0 ? (
            <p className="text-xs text-[#6C7A70] px-2">Belum ada penilaian tarbiyyah.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 px-2">
              {reportData.tarbiyyah[0].indicators.map((ind) => (
                <div
                  key={ind.key}
                  className="p-2.5 rounded-xl bg-[#FAFAF6] border border-[#EEF2EC] text-xs flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#46534A]">{ind.label}</span>
                  <span className="text-[#537A5C] font-bold shrink-0">
                    {TARBIYYAH_SCALE_LABELS[ind.score]} ({ind.score}/4)
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 5. Aktivitas Sensorik dan Motorik */}
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-[#46534A] px-3 py-1.5 rounded-xl bg-[#F3DDE5]/70">
            5. Aktivitas Sensorik &amp; Motorik
          </h3>
          {reportData.activities.length === 0 ? (
            <p className="text-xs text-[#6C7A70] px-2">
              Belum ada kegiatan pada rentang tanggal yang dipilih.
            </p>
          ) : (
            <div className="space-y-2 px-2">
              {reportData.activities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-[#FAFAF6] border border-[#EEF2EC] text-xs"
                >
                  <p className="font-bold text-[#46534A]">
                    {act.title} ({act.category} · {formatShortDateId(act.activityDate)})
                  </p>
                  <p className="text-[#6C7A70] mt-0.5">Pengamatan: {act.observation}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 6. Dokumentasi Foto Kegiatan */}
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-[#46534A] px-3 py-1.5 rounded-xl bg-[#F8E9B0]/60">
            6. Dokumentasi Foto Kegiatan ({reportData.photos.length} foto)
          </h3>
          {reportData.photos.length === 0 ? (
            <p className="text-xs text-[#6C7A70] px-2">
              Belum ada foto kegiatan pada periode ini.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 px-2">
              {reportData.photos.map((ph) => (
                <div key={ph.id} className="rounded-xl overflow-hidden border border-[#EEF2EC]">
                  <SafeImage
                    src={ph.photoUrl}
                    alt={ph.caption}
                    fallbackText="Foto Kegiatan"
                    className="w-full h-32 object-cover"
                  />
                  <p className="p-2 text-[11px] text-[#6C7A70]">{ph.caption}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 7 & 8. Catatan Pengajar & Rekomendasi Latihan di Rumah */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#FFF8EC] border border-[#EFE3CB] space-y-1.5">
            <h3 className="text-xs font-bold text-[#46534A]">7. Catatan Evaluasi Pengajar</h3>
            <p className="text-xs text-[#5A675E] leading-relaxed">
              {reportData.teacherEvaluation}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#DCECE2]/50 border border-[#CBE0D3] space-y-1.5">
            <h3 className="text-xs font-bold text-[#46534A]">
              8. Rekomendasi Latihan di Rumah
            </h3>
            <p className="text-xs text-[#5A675E] leading-relaxed">
              {reportData.homeRecommendation}
            </p>
          </div>
        </section>
      </article>

      {/* History of Previous Reports */}
      <section className="no-print pastel-card p-5 space-y-3">
        <h3 className="text-base font-bold text-[#46534A]">Riwayat Laporan Tersimpan</h3>
        {reportData.savedHistory.length === 0 ? (
          <p className="text-xs text-[#6C7A70]">
            Belum ada arsip laporan yang disimpan untuk santri ini.
          </p>
        ) : (
          <div className="divide-y divide-[#EFF2ED]">
            {reportData.savedHistory.map((rpt) => (
              <div
                key={rpt.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-[#46534A]">
                    {rpt.periodLabel} ({rpt.periodType})
                  </p>
                  <p className="text-xs text-[#6C7A70] tabular-nums">
                    {formatShortDateId(rpt.startDate)} – {formatShortDateId(rpt.endDate)} · Oleh{' '}
                    {rpt.createdBy}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate(rpt.startDate);
                      setEndDate(rpt.endDate);
                      setPeriodType(rpt.periodType);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#DCEAF4] text-[#2F3E4A] text-xs font-bold"
                  >
                    Tampilkan
                  </button>
                  {canCreateReport && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rpt)}
                      className="p-1.5 rounded-xl bg-[#F6D6C8]/70 text-[#46534A]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Save Report Modal */}
      {modalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-lg w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                Simpan &amp; Terbitkan Laporan Perkembangan
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-[#6C7A70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReport} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Label Periode *</label>
                <input
                  required
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Catatan Evaluasi Pengajar *
                </label>
                <textarea
                  required
                  rows={3}
                  value={teacherEvaluation}
                  onChange={(e) => setTeacherEvaluation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Rekomendasi Latihan di Rumah *
                </label>
                <textarea
                  required
                  rows={3}
                  value={homeRecommendation}
                  onChange={(e) => setHomeRecommendation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DCE3DA] text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#B8CDBB] text-[#2F3B33] text-xs font-bold"
                >
                  {saving ? 'Menyimpan...' : 'Terbitkan Laporan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Arsip Laporan?"
        description={`Hapus arsip laporan ${deleteTarget?.studentName} (${deleteTarget?.periodLabel})?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteReport}
      />
    </div>
  );
}
