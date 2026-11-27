import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useToast } from '../hooks/useToast';
import {
  deleteClassroom,
  deleteParent,
  deleteTeacher,
  saveClassroom,
  saveParent,
  saveTeacher,
} from '../services/firestoreService';
import { Classroom, ParentRecord, Teacher } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';

type Mode = 'teachers' | 'parents' | 'classes';

export function UsersManagementPage({ mode }: { mode: Mode }) {
  const { teachers, parents, classes, students } = useAppData();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Teacher / Parent shared fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [extra, setExtra] = useState('');

  // Class fields
  const [className, setClassName] = useState('');
  const [level, setLevel] = useState('TAUD Awal');
  const [schedule, setSchedule] = useState('Senin - Jumat · 07.30 - 11.00 WIB');
  const [teacherId, setTeacherId] = useState('');
  const [capacity, setCapacity] = useState(12);

  const openCreate = () => {
    setEditingId(undefined);
    setFullName('');
    setEmail('');
    setPhone('');
    setExtra('');
    setClassName('');
    setLevel('TAUD Awal');
    setSchedule('Senin - Jumat · 07.30 - 11.00 WIB');
    setTeacherId(teachers[0]?.id || '');
    setCapacity(12);
    setModalOpen(true);
  };

  const openEditTeacher = (t: Teacher) => {
    setEditingId(t.id);
    setFullName(t.fullName);
    setEmail(t.email);
    setPhone(t.phone);
    setExtra(t.specialization || '');
    setModalOpen(true);
  };

  const openEditParent = (p: ParentRecord) => {
    setEditingId(p.id);
    setFullName(p.fullName);
    setEmail(p.email);
    setPhone(p.whatsapp);
    setExtra(p.address || '');
    setModalOpen(true);
  };

  const openEditClass = (c: Classroom) => {
    setEditingId(c.id);
    setClassName(c.name);
    setLevel(c.level);
    setSchedule(c.schedule);
    setTeacherId(c.teacherId);
    setCapacity(c.capacity || 12);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (mode === 'teachers') {
        await saveTeacher(
          {
            fullName,
            email,
            phone,
            specialization: extra,
            classIds: [],
            isActive: true,
          },
          editingId
        );
        showToast(
          editingId ? 'Data pengajar diperbarui.' : 'Pengajar baru ditambahkan.',
          'success'
        );
      } else if (mode === 'parents') {
        await saveParent(
          {
            fullName,
            email,
            whatsapp: phone,
            address: extra,
            studentIds: [],
            isActive: true,
          },
          editingId
        );
        showToast(
          editingId ? 'Data orang tua diperbarui.' : 'Akun orang tua ditambahkan.',
          'success'
        );
      } else {
        const chosenTeacher = teachers.find((t) => t.id === teacherId) || teachers[0];
        await saveClassroom(
          {
            name: className,
            level,
            schedule,
            teacherId: chosenTeacher?.id || '',
            teacherUid: chosenTeacher?.uid || '',
            teacherEmail: chosenTeacher?.email || '',
            teacherName: chosenTeacher?.fullName || 'Belum ditentukan',
            capacity,
          },
          editingId
        );
        showToast(editingId ? 'Data kelas diperbarui.' : 'Kelas baru ditambahkan.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      if (mode === 'teachers') await deleteTeacher(deleteTarget.id);
      else if (mode === 'parents') await deleteParent(deleteTarget.id);
      else await deleteClassroom(deleteTarget.id);
      showToast(`${deleteTarget.name} berhasil dihapus.`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus data.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const titleMap: Record<Mode, { heading: string; sub: string; btn: string }> = {
    teachers: {
      heading: 'Data Pengajar / Ustadzah',
      sub: 'Kelola akun ustadzah agar dapat masuk menggunakan Google dan mengisi perkembangan santri.',
      btn: 'Tambah Pengajar',
    },
    parents: {
      heading: 'Data Orang Tua / Wali Santri',
      sub: 'Kelola akun orang tua dan tautan WhatsApp serta email Google untuk akses portal orang tua.',
      btn: 'Tambah Orang Tua',
    },
    classes: {
      heading: 'Kelas & Kelompok Belajar',
      sub: 'Atur kelompok halaqah, jadwal belajar, kapasitas, dan ustadzah penanggung jawab.',
      btn: 'Tambah Kelas',
    },
  };

  return (
    <div className="space-y-5">
      <div className="pastel-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#46534A]">{titleMap[mode].heading}</h2>
          <p className="text-xs text-[#6C7A70] mt-0.5">{titleMap[mode].sub}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {titleMap[mode].btn}
        </button>
      </div>

      {mode === 'teachers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {teachers.map((t) => (
            <div key={t.id} className="pastel-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#46534A]">{t.fullName}</h3>
                  <p className="text-xs text-[#537A5C] font-semibold mt-0.5">
                    {t.specialization || 'Pengajar TAUD'}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditTeacher(t)}
                    className="p-1.5 rounded-lg bg-[#FFF8EC] text-[#46534A]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ id: t.id, name: t.fullName })}
                    className="p-1.5 rounded-lg bg-[#F6D6C8]/70 text-[#46534A]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-xs text-[#6C7A70] space-y-1 pt-2 border-t border-[#EFF2ED]">
                <p>Email Google: {t.email}</p>
                <p className="tabular-nums">WhatsApp: {t.phone}</p>
                <p className="tabular-nums">
                  Santri dibimbing: {students.filter((s) => s.teacherEmail === t.email).length} anak
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {mode === 'parents' && (
        <div className="pastel-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FFF8EC] border-b border-[#EEF2EC] text-xs font-bold text-[#5A675E]">
                  <th className="py-3 px-4">Nama Orang Tua / Wali</th>
                  <th className="py-3 px-4">Email Google</th>
                  <th className="py-3 px-4">WhatsApp</th>
                  <th className="py-3 px-4">Santri Terhubung</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF2ED] text-xs">
                {parents.map((p) => {
                  const kids = students.filter(
                    (s) => s.parentEmail.toLowerCase() === p.email.toLowerCase()
                  );
                  return (
                    <tr key={p.id} className="hover:bg-[#FAFAF6]">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#46534A]">{p.fullName}</p>
                        <p className="text-[11px] text-[#6C7A70]">{p.address}</p>
                      </td>
                      <td className="py-3 px-4 text-[#46534A]">{p.email}</td>
                      <td className="py-3 px-4 tabular-nums text-[#46534A]">{p.whatsapp}</td>
                      <td className="py-3 px-4 text-[#537A5C] font-semibold">
                        {kids.length > 0 ? kids.map((k) => k.nickname).join(', ') : '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditParent(p)}
                            className="p-1.5 rounded-lg bg-[#FFF8EC] text-[#46534A]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: p.id, name: p.fullName })}
                            className="p-1.5 rounded-lg bg-[#F6D6C8]/70 text-[#46534A]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mode === 'classes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => {
            const count = students.filter((s) => s.classId === c.id).length;
            return (
              <div key={c.id} className="pastel-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#537A5C]">{c.level}</span>
                    <h3 className="text-sm font-bold text-[#46534A] mt-0.5">{c.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditClass(c)}
                      className="p-1.5 rounded-lg bg-[#FFF8EC] text-[#46534A]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id: c.id, name: c.name })}
                      className="p-1.5 rounded-lg bg-[#F6D6C8]/70 text-[#46534A]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-xs text-[#6C7A70] space-y-1 pt-2 border-t border-[#EFF2ED]">
                  <p>Pengajar: {c.teacherName}</p>
                  <p>Jadwal: {c.schedule}</p>
                  <p className="tabular-nums font-semibold text-[#46534A]">
                    Terisi {count} / {c.capacity || 15} santri
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-md w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                {editingId ? 'Edit Data' : titleMap[mode].btn}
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
              {mode === 'classes' ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Nama Kelas *</label>
                    <input
                      required
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="Halaqah An-Nahl A"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Tingkat / Kelompok</label>
                    <input
                      required
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Jadwal Belajar</label>
                    <input
                      required
                      value={schedule}
                      onChange={(e) => setSchedule(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Ustadzah Pengajar</label>
                    <select
                      value={teacherId}
                      onChange={(e) => setTeacherId(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    >
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Kapasitas Maksimal</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={capacity}
                      onChange={(e) => setCapacity(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Nama Lengkap *</label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Email Akun Google (untuk login) *
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Nomor WhatsApp *</label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {mode === 'teachers' ? 'Bidang Keahlian / Fokus' : 'Alamat Rumah'}
                    </label>
                    <input
                      value={extra}
                      onChange={(e) => setExtra(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                    />
                  </div>
                </>
              )}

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
        title="Konfirmasi Hapus"
        description={`Yakin ingin menghapus "${deleteTarget?.name}"?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
