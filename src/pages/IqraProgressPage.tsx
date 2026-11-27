import React, { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { deleteIqraProgress, saveIqraProgress } from '../services/firestoreService';
import { IQRA_STATUS_OPTIONS, IqraProgress, IqraStatus } from '../types';
import { formatShortDateId, todayIsoDate } from '../utils/formatters';
import { ConfirmModal } from '../components/ConfirmModal';

export function IqraProgressPage({
  selectedStudentId,
  onSelectStudent,
}: {
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
}) {
  const { activeRole, appUser } = useAuth();
  const { scopedStudents, scopedIqra } = useAppData();
  const { showToast } = useToast();

  const canEdit = activeRole === 'admin' || activeRole === 'teacher';
  const [filterStudentId, setFilterStudentId] = useState(selectedStudentId || 'all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IqraProgress | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IqraProgress | null>(null);
  const [saving, setSaving] = useState(false);

  const [studentId, setStudentId] = useState('');
  const [volume, setVolume] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastMasteredPage, setLastMasteredPage] = useState(1);
  const [totalVolumePages, setTotalVolumePages] = useState(32);
  const [material, setMaterial] = useState('');
  const [learningDate, setLearningDate] = useState(todayIsoDate());
  const [status, setStatus] = useState<IqraStatus>('Sedang belajar');
  const [teacherNote, setTeacherNote] = useState('');

  const activeFilterId =
    activeRole === 'parent'
      ? selectedStudentId || scopedStudents[0]?.id || 'all'
      : filterStudentId;

  const filteredList = useMemo(() => {
    return scopedIqra
      .filter((iq) => activeFilterId === 'all' || iq.studentId === activeFilterId)
      .sort((a, b) => b.learningDate.localeCompare(a.learningDate));
  }, [scopedIqra, activeFilterId]);

  const openCreate = () => {
    setEditing(null);
    const defaultStudent =
      (activeFilterId !== 'all' && scopedStudents.find((s) => s.id === activeFilterId)) ||
      scopedStudents[0];
    setStudentId(defaultStudent?.id || '');
    setVolume(1);
    setCurrentPage(1);
    setLastMasteredPage(0);
    setTotalVolumePages(32);
    setMaterial('');
    setLearningDate(todayIsoDate());
    setStatus('Sedang belajar');
    setTeacherNote('');
    setModalOpen(true);
  };

  const openEdit = (item: IqraProgress) => {
    setEditing(item);
    setStudentId(item.studentId);
    setVolume(item.volume);
    setCurrentPage(item.currentPage);
    setLastMasteredPage(item.lastMasteredPage);
    setTotalVolumePages(item.totalVolumePages);
    setMaterial(item.material);
    setLearningDate(item.learningDate);
    setStatus(item.status);
    setTeacherNote(item.teacherNote);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = scopedStudents.find((s) => s.id === studentId);
    if (!student) return;
    setSaving(true);
    try {
      await saveIqraProgress(
        {
          studentId: student.id,
          studentName: student.fullName,
          teacherUid: student.teacherUid || '',
          teacherEmail: student.teacherEmail,
          parentUid: student.parentUid || '',
          parentEmail: student.parentEmail,
          volume,
          currentPage,
          lastMasteredPage,
          totalVolumePages,
          material,
          learningDate,
          status,
          teacherNote,
          recordedBy: appUser?.displayName || 'Ustadzah',
        },
        editing?.id
      );
      showToast('Perkembangan Iqra berhasil disimpan.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data Iqra.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteIqraProgress(deleteTarget.id);
      showToast('Catatan Iqra berhasil dihapus.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus catatan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="pastel-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#DCEAF4] text-[#2F3E4A] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              Perkembangan Membaca Iqra (Jilid 1–6)
            </h2>
            <p className="text-xs text-[#6C7A70]">
              Indikator jilid, halaman sedang dipelajari, dan halaman terakhir yang dikuasai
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
              Catat Iqra
            </button>
          )}
        </div>
      </div>

      {/* Jilid 1-6 Visual Progress Indicator for single selected student */}
      {filteredList.length > 0 && (
        <div className="pastel-card p-5 bg-[#FFF8EC]/70 border-[#EFE3CB]">
          <p className="text-xs font-bold text-[#46534A] mb-3">
            Tahapan Jilid Iqra ({filteredList[0].studentName} saat ini di Jilid{' '}
            {filteredList[0].volume})
          </p>
          <div className="grid grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map((vol) => {
              const latestVol = filteredList[0].volume;
              const passed = vol < latestVol;
              const current = vol === latestVol;
              return (
                <div
                  key={vol}
                  className={`p-2.5 rounded-xl text-center border text-xs font-bold ${
                    current
                      ? 'bg-[#DCEAF4] border-[#9EC3DF] text-[#2F3E4A]'
                      : passed
                        ? 'bg-[#DCECE2] border-[#B8CDBB] text-[#2F3B33]'
                        : 'bg-white border-[#EEF2EC] text-[#98A49B]'
                  }`}
                >
                  Iqra {vol}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {filteredList.length === 0 ? (
        <div className="pastel-card p-10 text-center text-sm text-[#6C7A70]">
          Belum ada catatan perkembangan Iqra.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((item) => {
            const pct = Math.round(
              (item.lastMasteredPage / Math.max(1, item.totalVolumePages)) * 100
            );
            return (
              <div key={item.id} className="pastel-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#6C7A70]">
                      {item.studentName} · {formatShortDateId(item.learningDate)}
                    </p>
                    <h3 className="text-base font-bold text-[#46534A] mt-0.5">
                      Iqra Jilid {item.volume} — Halaman {item.currentPage}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-lg bg-[#DCEAF4] text-[#2F3E4A] text-[11px] font-bold">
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
                      Halaman dikuasai: {item.lastMasteredPage} / {item.totalVolumePages}
                    </span>
                    <span className="font-bold text-[#46534A] tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#FAFAF6] border border-[#EEF2EC] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full bg-[#6492B5] rounded-full"
                    />
                  </div>
                </div>

                <div className="text-xs text-[#5A675E] bg-[#FAFAF6] p-3 rounded-xl border border-[#EEF2EC] space-y-1">
                  <p>
                    <strong>Materi:</strong> {item.material || '-'}
                  </p>
                  <p>
                    <strong>Catatan Pengajar:</strong> {item.teacherNote || '-'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-lg w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                {editing ? 'Edit Perkembangan Iqra' : 'Catat Perkembangan Iqra'}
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
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                >
                  {scopedStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Jilid Iqra</label>
                  <select
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6].map((v) => (
                      <option key={v} value={v}>
                        Iqra {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Halaman Kini</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={currentPage}
                    onChange={(e) => setCurrentPage(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Dikuasai</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={lastMasteredPage}
                    onChange={(e) => setLastMasteredPage(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Total Hal.</label>
                  <input
                    type="number"
                    min={10}
                    max={50}
                    value={totalVolumePages}
                    onChange={(e) => setTotalVolumePages(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Belajar</label>
                  <input
                    type="date"
                    value={learningDate}
                    onChange={(e) => setLearningDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as IqraStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  >
                    {IQRA_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Materi yang Sedang Dipelajari *
                </label>
                <input
                  required
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="Contoh: Huruf sambung berharakat fathah"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Catatan Pengajar</label>
                <textarea
                  rows={2}
                  value={teacherNote}
                  onChange={(e) => setTeacherNote(e.target.value)}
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
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Catatan Iqra?"
        description={`Hapus catatan Iqra Jilid ${deleteTarget?.volume} untuk ${deleteTarget?.studentName}?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
