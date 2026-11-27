import React, { useMemo, useState } from 'react';
import { HeartHandshake, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  deleteTarbiyyahAssessment,
  saveTarbiyyahAssessment,
} from '../services/firestoreService';
import {
  TARBIYYAH_INDICATORS,
  TARBIYYAH_SCALE_LABELS,
  TarbiyyahAssessment,
  TarbiyyahIndicatorItem,
  TarbiyyahScore,
} from '../types';
import { currentMonthKey, formatShortDateId, monthKeyToLabel, todayIsoDate } from '../utils/formatters';
import { ConfirmModal } from '../components/ConfirmModal';

export function TarbiyyahPage({
  selectedStudentId,
  onSelectStudent,
}: {
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
}) {
  const { activeRole, appUser } = useAuth();
  const { scopedStudents, scopedTarbiyyah } = useAppData();
  const { showToast } = useToast();

  const canEdit = activeRole === 'admin' || activeRole === 'teacher';
  const [filterStudentId, setFilterStudentId] = useState(selectedStudentId || 'all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TarbiyyahAssessment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TarbiyyahAssessment | null>(null);
  const [saving, setSaving] = useState(false);

  const [studentId, setStudentId] = useState('');
  const [assessmentDate, setAssessmentDate] = useState(todayIsoDate());
  const [periodLabel, setPeriodLabel] = useState(monthKeyToLabel(currentMonthKey()));
  const [indicators, setIndicators] = useState<TarbiyyahIndicatorItem[]>(() =>
    TARBIYYAH_INDICATORS.map((i) => ({ ...i, score: 3, note: '' }))
  );
  const [summaryNote, setSummaryNote] = useState('');

  const activeFilterId =
    activeRole === 'parent'
      ? selectedStudentId || scopedStudents[0]?.id || 'all'
      : filterStudentId;

  const filteredList = useMemo(() => {
    return scopedTarbiyyah
      .filter((t) => activeFilterId === 'all' || t.studentId === activeFilterId)
      .sort((a, b) => b.assessmentDate.localeCompare(a.assessmentDate));
  }, [scopedTarbiyyah, activeFilterId]);

  const openCreate = () => {
    setEditing(null);
    const defaultStudent =
      (activeFilterId !== 'all' && scopedStudents.find((s) => s.id === activeFilterId)) ||
      scopedStudents[0];
    setStudentId(defaultStudent?.id || '');
    setAssessmentDate(todayIsoDate());
    setPeriodLabel(monthKeyToLabel(currentMonthKey()));
    setIndicators(TARBIYYAH_INDICATORS.map((i) => ({ ...i, score: 3, note: '' })));
    setSummaryNote('');
    setModalOpen(true);
  };

  const openEdit = (item: TarbiyyahAssessment) => {
    setEditing(item);
    setStudentId(item.studentId);
    setAssessmentDate(item.assessmentDate);
    setPeriodLabel(item.periodLabel);
    setIndicators(item.indicators);
    setSummaryNote(item.summaryNote);
    setModalOpen(true);
  };

  const updateIndicator = (
    idx: number,
    patch: Partial<TarbiyyahIndicatorItem>
  ) => {
    setIndicators((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = scopedStudents.find((s) => s.id === studentId);
    if (!student) return;
    setSaving(true);
    try {
      const avg =
        indicators.reduce((acc, i) => acc + i.score, 0) / Math.max(1, indicators.length);
      await saveTarbiyyahAssessment(
        {
          studentId: student.id,
          studentName: student.fullName,
          teacherUid: student.teacherUid || '',
          teacherEmail: student.teacherEmail,
          parentUid: student.parentUid || '',
          parentEmail: student.parentEmail,
          assessmentDate,
          periodLabel,
          indicators,
          averageScore: Number(avg.toFixed(2)),
          summaryNote,
          recordedBy: appUser?.displayName || 'Ustadzah',
        },
        editing?.id
      );
      showToast('Penilaian tarbiyyah berhasil disimpan.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan penilaian.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteTarbiyyahAssessment(deleteTarget.id);
      showToast('Penilaian tarbiyyah dihapus.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="pastel-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E7E1F2] text-[#46534A] flex items-center justify-center shrink-0">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              Penilaian Tarbiyyah &amp; Pembiasaan Islami
            </h2>
            <p className="text-xs text-[#6C7A70]">
              10 indikator adab dan karakter anak dengan skala penilaian 1 hingga 4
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
              Input Penilaian
            </button>
          )}
        </div>
      </div>

      {/* Rubric Legend */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {([1, 2, 3, 4] as TarbiyyahScore[]).map((score) => (
          <div
            key={score}
            className="px-3.5 py-2.5 rounded-2xl bg-white border border-[#E7ECE5] text-xs"
          >
            <span className="font-bold text-[#537A5C]">Skala {score}: </span>
            <span className="text-[#46534A]">{TARBIYYAH_SCALE_LABELS[score]}</span>
          </div>
        ))}
      </div>

      {filteredList.length === 0 ? (
        <div className="pastel-card p-10 text-center text-sm text-[#6C7A70]">
          Belum ada penilaian tarbiyyah yang tercatat.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredList.map((item) => (
            <div key={item.id} className="pastel-card p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#6C7A70]">
                    {item.periodLabel} · {formatShortDateId(item.assessmentDate)} · Oleh{' '}
                    {item.recordedBy}
                  </p>
                  <h3 className="text-base font-bold text-[#46534A] mt-0.5">
                    {item.studentName}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-[#E7E1F2] text-[#46534A] text-xs font-bold tabular-nums">
                    Rata-rata: {item.averageScore.toFixed(1)} / 4.0
                  </span>
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="p-2 rounded-xl bg-[#FFF8EC] text-[#46534A]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-2 rounded-xl bg-[#F6D6C8]/70 text-[#46534A]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {item.indicators.map((ind) => {
                  const tone =
                    ind.score === 4
                      ? 'bg-[#DCECE2] text-[#2F3B33]'
                      : ind.score === 3
                        ? 'bg-[#DCEAF4] text-[#2F3E4A]'
                        : ind.score === 2
                          ? 'bg-[#F8E9B0] text-[#46534A]'
                          : 'bg-[#F6D6C8] text-[#46534A]';

                  return (
                    <div
                      key={ind.key}
                      className="p-3.5 rounded-2xl bg-[#FAFAF6] border border-[#EEF2EC] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#46534A]">{ind.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold shrink-0 ${tone}`}
                        >
                          {ind.score}/4 · {TARBIYYAH_SCALE_LABELS[ind.score]}
                        </span>
                      </div>
                      {ind.note && <p className="text-[11px] text-[#6C7A70]">{ind.note}</p>}
                    </div>
                  );
                })}
              </div>

              {item.summaryNote && (
                <div className="p-4 rounded-2xl bg-[#FFF8EC] border border-[#EFE3CB] text-xs text-[#46534A]">
                  <strong>Evaluasi Umum Pengajar:</strong> {item.summaryNote}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 overflow-y-auto">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-3xl w-full p-6 shadow-lg my-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                {editing ? 'Edit Penilaian Tarbiyyah' : 'Form Penilaian Tarbiyyah'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-[#6C7A70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Santri *</label>
                  <select
                    disabled={Boolean(editing)}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-semibold"
                  >
                    {scopedStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Periode Penilaian</label>
                  <input
                    required
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={assessmentDate}
                    onChange={(e) => setAssessmentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {indicators.map((ind, idx) => (
                  <div
                    key={ind.key}
                    className="p-3.5 rounded-2xl bg-[#FAFAF6] border border-[#EEF2EC] space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#46534A]">
                        {idx + 1}. {ind.label}
                      </span>
                      <div className="flex items-center gap-1">
                        {([1, 2, 3, 4] as TarbiyyahScore[]).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => updateIndicator(idx, { score: sc })}
                            title={TARBIYYAH_SCALE_LABELS[sc]}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                              ind.score === sc
                                ? 'bg-[#B8CDBB] text-[#2F3B33]'
                                : 'bg-white border border-[#DCE3DA] text-[#6C7A70]'
                            }`}
                          >
                            {sc}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      value={ind.note}
                      onChange={(e) => updateIndicator(idx, { note: e.target.value })}
                      placeholder={`Catatan untuk ${ind.label.toLowerCase()} (opsional)...`}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7ECE5] bg-white text-xs"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Catatan Ringkasan Perkembangan Karakter
                </label>
                <textarea
                  rows={2}
                  value={summaryNote}
                  onChange={(e) => setSummaryNote(e.target.value)}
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
                  {saving ? 'Menyimpan...' : 'Simpan Penilaian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Penilaian Tarbiyyah?"
        description={`Hapus penilaian tarbiyyah ${deleteTarget?.studentName} periode ${deleteTarget?.periodLabel}?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
