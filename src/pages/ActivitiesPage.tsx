import React, { useMemo, useState } from 'react';
import { Camera, Images, Palette, Plus, Trash2, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { deleteActivity, saveActivityWithPhotos } from '../services/firestoreService';
import { uploadImageResilient } from '../services/storageService';
import { ACTIVITY_CATEGORIES, Activity, ActivityCategory } from '../types';
import { formatShortDateId, todayIsoDate } from '../utils/formatters';
import { compressImageToDataUrl } from '../utils/imageUtils';
import { ConfirmModal } from '../components/ConfirmModal';
import { SafeImage } from '../components/SafeImage';

interface PendingPhoto {
  file: File;
  previewUrl: string;
  caption: string;
}

export function ActivitiesPage({
  selectedStudentId,
  onSelectStudent,
}: {
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
}) {
  const { activeRole, appUser } = useAuth();
  const { scopedStudents, scopedActivities, scopedPhotos } = useAppData();
  const { showToast } = useToast();

  const canEdit = activeRole === 'admin' || activeRole === 'teacher';
  const [filterStudentId, setFilterStudentId] = useState(selectedStudentId || 'all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<{ url: string; caption: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Activity | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('Motorik halus');
  const [activityDate, setActivityDate] = useState(todayIsoDate());
  const [description, setDescription] = useState('');
  const [objective, setObjective] = useState('');
  const [observation, setObservation] = useState('');
  const [extraNote, setExtraNote] = useState('');
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);

  const activeFilterId =
    activeRole === 'parent'
      ? selectedStudentId || scopedStudents[0]?.id || 'all'
      : filterStudentId;

  const filteredActivities = useMemo(() => {
    return scopedActivities
      .filter((a) => activeFilterId === 'all' || a.studentId === activeFilterId)
      .filter((a) => categoryFilter === 'all' || a.category === categoryFilter)
      .sort((a, b) => b.activityDate.localeCompare(a.activityDate));
  }, [scopedActivities, activeFilterId, categoryFilter]);

  const openCreate = () => {
    const defaultStudent =
      (activeFilterId !== 'all' && scopedStudents.find((s) => s.id === activeFilterId)) ||
      scopedStudents[0];
    setStudentId(defaultStudent?.id || '');
    setTitle('');
    setCategory('Motorik halus');
    setActivityDate(todayIsoDate());
    setDescription('');
    setObjective('');
    setObservation('');
    setExtraNote('');
    setPendingPhotos([]);
    setModalOpen(true);
  };

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 6 - pendingPhotos.length;
    const picked = files.slice(0, Math.max(0, remaining));
    const prepared: PendingPhoto[] = [];

    for (const file of picked) {
      try {
        const previewUrl = await compressImageToDataUrl(file, 720, 0.72);
        prepared.push({
          file,
          previewUrl,
          caption: title || file.name.replace(/\.[^.]+$/, ''),
        });
      } catch {
        showToast(`Gagal membaca foto ${file.name}`, 'error');
      }
    }
    setPendingPhotos((prev) => [...prev, ...prepared]);
  };

  const removePendingPhoto = (idx: number) => {
    setPendingPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = scopedStudents.find((s) => s.id === studentId);
    if (!student) return;
    setSaving(true);
    try {
      const uploadedPhotos: { photoUrl: string; caption: string }[] = [];
      for (const p of pendingPhotos) {
        const url = await uploadImageResilient(p.file, `activities/${student.id}`);
        uploadedPhotos.push({ photoUrl: url, caption: p.caption || title });
      }

      await saveActivityWithPhotos(
        {
          studentId: student.id,
          studentName: student.fullName,
          teacherUid: student.teacherUid || '',
          teacherEmail: student.teacherEmail,
          parentUid: student.parentUid || '',
          parentEmail: student.parentEmail,
          title,
          category,
          activityDate,
          description,
          objective,
          observation,
          extraNote,
          recordedBy: appUser?.displayName || 'Ustadzah',
        },
        uploadedPhotos
      );
      showToast('Aktivitas & dokumentasi foto berhasil disimpan.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan aktivitas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteActivity(deleteTarget);
      showToast('Dokumentasi aktivitas berhasil dihapus.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus aktivitas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="pastel-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#F3DDE5] text-[#46534A] flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              Aktivitas Sensorik, Motorik &amp; Dokumentasi Foto
            </h2>
            <p className="text-xs text-[#6C7A70]">
              Catatan kegiatan bermain edukatif dan galeri foto anak untuk orang tua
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

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori"
            className="px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-bold text-[#46534A]"
          >
            <option value="all">Semua Kategori</option>
            {ACTIVITY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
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
              Catat Aktivitas &amp; Foto
            </button>
          )}
        </div>
      </div>

      {/* Activity Feed & Gallery */}
      {filteredActivities.length === 0 ? (
        <div className="pastel-card p-10 text-center text-sm text-[#6C7A70]">
          Belum ada dokumentasi aktivitas sensorik dan motorik.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredActivities.map((act) => {
            const photos = scopedPhotos.filter((p) => act.photoIds?.includes(p.id));
            return (
              <article key={act.id} className="pastel-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#537A5C]">
                      {act.category} · {formatShortDateId(act.activityDate)} · {act.studentName}
                    </p>
                    <h3 className="text-base font-bold text-[#46534A] mt-0.5">{act.title}</h3>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(act)}
                      className="p-2 rounded-xl bg-[#F6D6C8]/70 text-[#46534A] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {photos.length > 0 && (
                  <div
                    className={`grid gap-2.5 ${
                      photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                    }`}
                  >
                    {photos.map((ph) => (
                      <button
                        key={ph.id}
                        type="button"
                        onClick={() => setLightboxUrl({ url: ph.photoUrl, caption: ph.caption })}
                        className="group relative rounded-2xl overflow-hidden border border-[#EEF2EC] bg-[#FAFAF6] text-left"
                      >
                        <SafeImage
                          src={ph.photoUrl}
                          alt={ph.caption}
                          fallbackText={act.title}
                          className="w-full h-44 object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2 text-xs text-[#5A675E] bg-[#FAFAF6] p-4 rounded-2xl border border-[#EEF2EC]">
                  <p>
                    <strong>Deskripsi:</strong> {act.description}
                  </p>
                  <p>
                    <strong>Tujuan / Manfaat:</strong> {act.objective}
                  </p>
                  <p>
                    <strong>Hasil Pengamatan:</strong> {act.observation}
                  </p>
                  {act.extraNote && (
                    <p>
                      <strong>Catatan Tambahan:</strong> {act.extraNote}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Input Aktivitas + Multi-Photo Preview */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 overflow-y-auto">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-2xl w-full p-6 shadow-lg my-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                Catat Aktivitas &amp; Unggah Foto Kegiatan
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Santri *</label>
                  <select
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
                  <label className="block text-xs font-semibold mb-1">Kategori Kegiatan</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-semibold"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Kegiatan</label>
                  <input
                    type="date"
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Nama Kegiatan *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Meronce manik kayu & mengenal warna"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Deskripsi Aktivitas *</label>
                  <textarea
                    required
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tujuan / Manfaat *</label>
                  <textarea
                    required
                    rows={2}
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Hasil Pengamatan Pengajar *
                </label>
                <textarea
                  required
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Catatan Tambahan</label>
                <input
                  value={extraNote}
                  onChange={(e) => setExtraNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              {/* Multi-photo upload with live preview */}
              <div className="p-4 rounded-2xl bg-[#FFF8EC] border border-[#EFE3CB] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#46534A]">
                    <Images className="w-4 h-4 text-[#537A5C]" />
                    <span>Foto Dokumentasi (Maksimal 6 foto)</span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#DCE3DA] text-xs font-bold text-[#46534A] cursor-pointer hover:bg-[#FAFAF6]">
                    <Camera className="w-3.5 h-3.5" />
                    Tambah Foto
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                {pendingPhotos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {pendingPhotos.map((p, idx) => (
                      <div
                        key={idx}
                        className="relative rounded-xl overflow-hidden border border-[#E7ECE5] bg-white"
                      >
                        <img
                          src={p.previewUrl}
                          alt={p.caption}
                          className="w-full h-24 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePendingPhoto(idx)}
                          aria-label="Hapus preview foto"
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-white/90 text-[#46534A] shadow"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
                  {saving ? 'Mengunggah & Menyimpan...' : 'Simpan Dokumentasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="bg-white rounded-[20px] max-w-2xl w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxUrl.url}
              alt={lightboxUrl.caption}
              className="w-full max-h-[75vh] object-contain bg-[#FAFAF6]"
            />
            <div className="p-4 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#46534A]">{lightboxUrl.caption}</p>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="px-3 py-1.5 rounded-xl bg-[#DCECE2] text-xs font-bold text-[#2F3B33]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Aktivitas?"
        description={`Hapus dokumentasi "${deleteTarget?.title}" beserta fotonya?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
