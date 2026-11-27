import { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { deleteStudent, saveStudent } from '../services/firestoreService';
import { Student } from '../types';
import { formatShortDateId } from '../utils/formatters';
import { ConfirmModal } from '../components/ConfirmModal';
import { SafeImage } from '../components/SafeImage';
import { StudentFormModal } from '../components/StudentFormModal';

interface StudentsPageProps {
  onOpenProfile: (studentId: string) => void;
}

export function StudentsPage({ onOpenProfile }: StudentsPageProps) {
  const { activeRole } = useAuth();
  const { scopedStudents, classes, settings } = useAppData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'aktif' | 'nonaktif'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = activeRole === 'admin';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedStudents.filter((s) => {
      const matchQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.nickname.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.motherName.toLowerCase().includes(q) ||
        s.parentEmail.toLowerCase().includes(q);
      const matchClass = classFilter === 'all' || s.classId === classFilter;
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchQuery && matchClass && matchStatus;
    });
  }, [scopedStudents, search, classFilter, statusFilter]);

  const handleSave = async (
    data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    await saveStudent(data, existingId);
    showToast(
      existingId ? 'Data santri berhasil diperbarui.' : 'Santri baru berhasil ditambahkan.',
      'success'
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudent) return;
    setDeleting(true);
    try {
      await deleteStudent(deletingStudent.id);
      showToast(`Data santri ${deletingStudent.fullName} telah dihapus.`, 'success');
      setDeletingStudent(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus santri.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <div className="pastel-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#6C7A70] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama santri atau orang tua..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter kelas"
            className="px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm text-[#46534A]"
          >
            <option value="all">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAFAF6] border border-[#E7ECE5]">
            {(['all', 'aktif', 'nonaktif'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-[#DCECE2] text-[#2F3B33]'
                    : 'text-[#6C7A70] hover:text-[#46534A]'
                }`}
              >
                {st === 'all' ? 'Semua' : st}
              </button>
            ))}
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingStudent(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Santri
          </button>
        )}
      </div>

      {/* Students Table / Cards */}
      {filtered.length === 0 ? (
        <div className="pastel-card p-10 text-center space-y-2">
          <p className="text-base font-bold text-[#46534A]">Belum ada data santri ditemukan</p>
          <p className="text-sm text-[#6C7A70]">
            Ubah kata kunci pencarian atau tambahkan data santri baru.
          </p>
        </div>
      ) : (
        <div className="pastel-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FFF8EC] border-b border-[#EEF2EC] text-xs font-bold text-[#5A675E]">
                  <th className="py-3.5 px-4">Santri</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4">Orang Tua / Wali</th>
                  <th className="py-3.5 px-4">Mulai Belajar</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF2ED] text-sm">
                {filtered.map((st) => (
                  <tr key={st.id} className="hover:bg-[#FAFAF6]/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={st.photoUrl}
                          alt={st.fullName}
                          fallbackText={st.nickname}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 text-xs"
                        />
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenProfile(st.id)}
                            className="font-bold text-[#46534A] hover:text-[#537A5C] text-left"
                          >
                            {st.fullName}
                          </button>
                          <p className="text-xs text-[#6C7A70]">
                            {st.nickname} · {st.gender}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#46534A]">
                      {st.className}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-semibold text-[#46534A]">
                        {st.motherName} &amp; {st.fatherName}
                      </p>
                      <p className="text-[11px] text-[#6C7A70] tabular-nums">
                        {st.parentWhatsapp || st.parentEmail}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6C7A70] tabular-nums">
                      {formatShortDateId(st.startDate)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          st.status === 'aktif'
                            ? 'bg-[#DCECE2] text-[#2F3B33]'
                            : 'bg-[#F6D6C8] text-[#46534A]'
                        }`}
                      >
                        {st.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(st.id)}
                          title="Lihat Profil Lengkap"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#DCEAF4] text-xs font-semibold text-[#2F3E4A] hover:bg-[#cde0ee]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Profil
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStudent(st);
                                setModalOpen(true);
                              }}
                              title="Edit Santri"
                              className="p-2 rounded-xl bg-[#FFF8EC] text-[#46534A] hover:bg-[#f7ebd4]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingStudent(st)}
                              title="Hapus Santri"
                              className="p-2 rounded-xl bg-[#F6D6C8]/70 text-[#46534A] hover:bg-[#f2c4b0]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <StudentFormModal
        open={modalOpen}
        initialStudent={editingStudent}
        classes={classes}
        defaultSpp={settings?.defaultMonthlySpp || 350000}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />

      <ConfirmModal
        open={Boolean(deletingStudent)}
        title="Hapus Data Santri?"
        description={`Apakah Anda yakin ingin menghapus data santri "${deletingStudent?.fullName}"? Tindakan ini tidak dapat dibatalkan.`}
        loading={deleting}
        onCancel={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
