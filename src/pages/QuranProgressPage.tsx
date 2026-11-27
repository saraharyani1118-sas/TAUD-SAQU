import React, { useMemo, useState } from 'react';
import { BookOpenCheck, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  deleteQuranMemorization,
  saveQuranMemorization,
} from '../services/firestoreService';
import {
  JUZ_AMMA_SURAHS,
  QURAN_STATUS_OPTIONS,
  QuranMemorization,
  QuranStatus,
} from '../types';
import { formatShortDateId, todayIsoDate } from '../utils/formatters';
import { ConfirmModal } from '../components/ConfirmModal';

export function QuranProgressPage({
  selectedStudentId,
  onSelectStudent,
}: {
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
}) {
  const { activeRole, appUser } = useAuth();
  const { scopedStudents, scopedQuran } = useAppData();
  const { showToast } = useToast();

  const canEdit = activeRole === 'admin' || activeRole === 'teacher';
  const [filterStudentId, setFilterStudentId] = useState(selectedStudentId || 'all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QuranMemorization | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuranMemorization | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [studentId, setStudentId] = useState('');
  const [surahNumber, setSurahNumber] = useState(114);
  const [memorizedAyah, setMemorizedAyah] = useState(1);
  const [status, setStatus] = useState<QuranStatus>('Sedang menghafal');
  const [startDate, setStartDate] = useState(todayIsoDate());
  const [completedDate, setCompletedDate] = useState('');
  const [teacherNote, setTeacherNote] = useState('');

  const selectedSurah =
    JUZ_AMMA_SURAHS.find((s) => s.number === Number(surahNumber)) || JUZ_AMMA_SURAHS[0];

  const activeFilterId =
    activeRole === 'parent'
      ? selectedStudentId || scopedStudents[0]?.id || 'all'
      : filterStudentId;

  const filteredList = useMemo(() => {
    return scopedQuran
      .filter((q) => activeFilterId === 'all' || q.studentId === activeFilterId)
      .sort((a, b) => a.surahNumber - b.surahNumber);
  }, [scopedQuran, activeFilterId]);

  const progressSummary = useMemo(() => {
    const totalAyah = filteredList.reduce((acc, q) => acc + q.totalAyah, 0);
    const memorized = filteredList.reduce((acc, q) => acc + q.memorizedAyah, 0);
    const pct = totalAyah > 0 ? Math.round((memorized / totalAyah) * 100) : 0;
    const lancarCount = filteredList.filter(
      (q) => q.status === 'Lancar' || q.status === 'Sudah hafal'
    ).length;
    return { totalAyah, memorized, pct, lancarCount };
  }, [filteredList]);

  const openCreate = () => {
    setEditing(null);
    const defaultStudent =
      (activeFilterId !== 'all' && scopedStudents.find((s) => s.id === activeFilterId)) ||
      scopedStudents[0];
    setStudentId(defaultStudent?.id || '');
    setSurahNumber(114);
    setMemorizedAyah(3);
    setStatus('Sedang menghafal');
    setStartDate(todayIsoDate());
    setCompletedDate('');
    setTeacherNote('');
    setModalOpen(true);
  };

  const openEdit = (item: QuranMemorization) => {
    setEditing(item);
    setStudentId(item.studentId);
    setSurahNumber(item.surahNumber);
    setMemorizedAyah(item.memorizedAyah);
    setStatus(item.status);
    setStartDate(item.startDate);
    setCompletedDate(item.completedDate || '');
    setTeacherNote(item.teacherNote);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = scopedStudents.find((s) => s.id === studentId);
    if (!student) return;
    setSaving(true);
    try {
      await saveQuranMemorization(
        {
          studentId: student.id,
          studentName: student.fullName,
          teacherUid: student.teacherUid || '',
          teacherEmail: student.teacherEmail,
          parentUid: student.parentUid || '',
          parentEmail: student.parentEmail,
          surahNumber: selectedSurah.number,
          surahName: selectedSurah.name,
          totalAyah: selectedSurah.totalAyah,
          memorizedAyah: Math.min(selectedSurah.totalAyah, Math.max(0, memorizedAyah)),
          status,
          startDate,
          completedDate:
            status === 'Sudah hafal' || status === 'Lancar'
              ? completedDate || todayIsoDate()
              : completedDate,
          teacherNote,
          recordedBy: appUser?.displayName || 'Ustadzah',
        },
        editing?.id
      );
      showToast('Perkembangan hafalan surat berhasil disimpan.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan hafalan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteQuranMemorization(deleteTarget.id);
      showToast('Catatan hafalan surat dihapus.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Student Selector */}
      <div className="pastel-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#DCECE2] text-[#2F3B33] flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              Perkembangan Hafalan Surat Al-Qur&apos;an
            </h2>
            <p className="text-xs text-[#6C7A70]">
              Pantau jumlah ayat, status kelancaran, dan catatan tajwid pengajar
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeFilterId}
            onChange={(e) => {
              setFilterStudentId(e.target.value);
              if (e.target.value !== 'all') onSelectStudent(e.target.value);
            }}
            aria-label="Filter santri"
            className="px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-bold text-[#46534A]"
          >
            {activeRole !== 'parent' && <option value="all">Semua Santri</option>}
            {scopedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>

          {canEdit && (
            <button
              type="button"
              onClick={openCreate}
              disabled={scopedStudents.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Input Hafalan
            </button>
          )}
        </div>
      </div>

      {/* Progress Summary */}
      <div className="pastel-card p-5 bg-[#FFF8EC]/70 border-[#EFE3CB] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#46534A]">
          <span>
            Progres Keseluruhan ({progressSummary.lancarCount} dari {filteredList.length} surat
            sudah hafal / lancar)
          </span>
          <span className="tabular-nums text-[#537A5C]">
            {progressSummary.memorized} / {progressSummary.totalAyah} ayat ({progressSummary.pct}%)
          </span>
        </div>
        <div className="h-3 rounded-full bg-white border border-[#EFE3CB] overflow-hidden">
          <div
            style={{ width: `${progressSummary.pct}%` }}
            className="h-full bg-[#B8CDBB] rounded-full transition-all duration-300"
          />
        </div>
      </div>

      {/* Surah Cards */}
      {filteredList.length === 0 ? (
        <div className="pastel-card p-10 text-center text-sm text-[#6C7A70]">
          Belum ada catatan hafalan surat untuk pilihan santri ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((item) => {
            const pct = Math.round((item.memorizedAyah / Math.max(1, item.totalAyah)) * 100);
            const badgeColor =
              item.status === 'Lancar' || item.status === 'Sudah hafal'
                ? 'bg-[#DCECE2] text-[#2F3B33]'
                : item.status === 'Perlu murojaah'
                  ? 'bg-[#F8E9B0] text-[#46534A]'
                  : 'bg-[#DCEAF4] text-[#2F3E4A]';

            return (
              <div key={item.id} className="pastel-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#6C7A70]">
                      {item.studentName} · QS. Ke-{item.surahNumber}
                    </p>
                    <h3 className="text-base font-bold text-[#46534A] mt-0.5">
                      {item.surahName}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${badgeColor}`}>
                      {item.status}
                    </span>
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg bg-[#FFF8EC] text-[#46534A]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="p-1.5 rounded-lg bg-[#F6D6C8]/70 text-[#46534A]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#6C7A70]">
                    <span className="tabular-nums">
                      Hafal {item.memorizedAyah} dari {item.totalAyah} ayat
                    </span>
                    <span className="font-bold text-[#46534A] tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#FAFAF6] border border-[#EEF2EC] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full bg-[#B8CDBB] rounded-full"
                    />
                  </div>
                </div>

                <p className="text-xs text-[#5A675E] bg-[#FAFAF6] p-3 rounded-xl border border-[#EEF2EC]">
                  {item.teacherNote || 'Belum ada catatan tajwid atau pelafalan.'}
                </p>

                <div className="flex items-center justify-between text-[11px] text-[#6C7A70] pt-1">
                  <span>Mulai: {formatShortDateId(item.startDate)}</span>
                  <span>
                    {item.completedDate
                      ? `Selesai: ${formatShortDateId(item.completedDate)}`
                      : `Oleh ${item.recordedBy}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Input / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-lg w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                {editing ? 'Perbarui Hafalan Surat' : 'Input Hafalan Surat Santri'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-[#6C7A70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Santri *</label>
                <select
                  disabled={Boolean(editing)}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm disabled:opacity-60"
                >
                  {scopedStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.className})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Pilih Surat *</label>
                  <select
                    disabled={Boolean(editing)}
                    value={surahNumber}
                    onChange={(e) => {
                      const num = Number(e.target.value);
                      setSurahNumber(num);
                      const found = JUZ_AMMA_SURAHS.find((s) => s.number === num);
                      if (found && memorizedAyah > found.totalAyah) {
                        setMemorizedAyah(found.totalAyah);
                      }
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm disabled:opacity-60"
                  >
                    {JUZ_AMMA_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name} ({s.totalAyah} ayat)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Ayat Terhafal (maks {selectedSurah.totalAyah})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={selectedSurah.totalAyah}
                    value={memorizedAyah}
                    onChange={(e) => setMemorizedAyah(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Status Hafalan</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as QuranStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-semibold"
                  >
                    {QURAN_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Selesai</label>
                  <input
                    type="date"
                    value={completedDate}
                    onChange={(e) => setCompletedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Catatan Kelancaran, Pelafalan &amp; Tajwid
                </label>
                <textarea
                  rows={3}
                  value={teacherNote}
                  onChange={(e) => setTeacherNote(e.target.value)}
                  placeholder="Contoh: Makhraj huruf qaf sudah tepat, perlu memperhatikan mad thabi'i."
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
                  {saving ? 'Menyimpan...' : 'Simpan Hafalan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Catatan Hafalan?"
        description={`Hapus catatan QS. ${deleteTarget?.surahName} untuk ${deleteTarget?.studentName}?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
