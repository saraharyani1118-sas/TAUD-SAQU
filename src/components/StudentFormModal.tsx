import React, { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { Classroom, Gender, Student, StudentStatus } from '../types';
import { uploadImageResilient } from '../services/storageService';
import { compressImageToDataUrl } from '../utils/imageUtils';
import { todayIsoDate } from '../utils/formatters';
import { SafeImage } from './SafeImage';

interface StudentFormModalProps {
  open: boolean;
  initialStudent?: Student | null;
  classes: Classroom[];
  defaultSpp?: number;
  onClose: () => void;
  onSave: (
    data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
}

export function StudentFormModal({
  open,
  initialStudent,
  classes,
  defaultSpp = 350000,
  onClose,
  onSave,
}: StudentFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<Gender>('Laki-laki');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [parentWhatsapp, setParentWhatsapp] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [address, setAddress] = useState('');
  const [classId, setClassId] = useState('');
  const [startDate, setStartDate] = useState(todayIsoDate());
  const [monthlySpp, setMonthlySpp] = useState(defaultSpp);
  const [status, setStatus] = useState<StudentStatus>('aktif');
  const [photoUrl, setPhotoUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setSelectedFile(null);
    if (initialStudent) {
      setFullName(initialStudent.fullName);
      setNickname(initialStudent.nickname);
      setBirthPlace(initialStudent.birthPlace);
      setBirthDate(initialStudent.birthDate);
      setGender(initialStudent.gender);
      setFatherName(initialStudent.fatherName);
      setMotherName(initialStudent.motherName);
      setParentWhatsapp(initialStudent.parentWhatsapp);
      setParentEmail(initialStudent.parentEmail);
      setAddress(initialStudent.address);
      setClassId(initialStudent.classId);
      setStartDate(initialStudent.startDate);
      setMonthlySpp(initialStudent.monthlySpp);
      setStatus(initialStudent.status);
      setPhotoUrl(initialStudent.photoUrl || '');
    } else {
      setFullName('');
      setNickname('');
      setBirthPlace('Depok');
      setBirthDate('2021-01-01');
      setGender('Laki-laki');
      setFatherName('');
      setMotherName('');
      setParentWhatsapp('');
      setParentEmail('');
      setAddress('');
      setClassId(classes[0]?.id || '');
      setStartDate(todayIsoDate());
      setMonthlySpp(defaultSpp);
      setStatus('aktif');
      setPhotoUrl('');
    }
  }, [open, initialStudent, classes, defaultSpp]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    try {
      const preview = await compressImageToDataUrl(file, 480, 0.72);
      setPhotoUrl(preview);
    } catch {
      setErrorMsg('Format foto tidak dapat dibaca.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !nickname.trim() || !parentEmail.trim()) {
      setErrorMsg('Mohon lengkapi nama lengkap, nama panggilan, dan email orang tua.');
      return;
    }
    const chosenClass = classes.find((c) => c.id === classId) || classes[0];
    if (!chosenClass) {
      setErrorMsg('Silakan buat data kelas terlebih dahulu sebelum menambah santri.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      let finalPhotoUrl = photoUrl;
      if (selectedFile) {
        finalPhotoUrl = await uploadImageResilient(
          selectedFile,
          `students/${initialStudent?.id || 'new'}`
        );
      }

      await onSave(
        {
          photoUrl: finalPhotoUrl,
          fullName: fullName.trim(),
          nickname: nickname.trim(),
          birthPlace: birthPlace.trim(),
          birthDate,
          gender,
          fatherName: fatherName.trim(),
          motherName: motherName.trim(),
          parentWhatsapp: parentWhatsapp.trim(),
          parentEmail: parentEmail.trim().toLowerCase(),
          parentUid: initialStudent?.parentUid || '',
          address: address.trim(),
          classId: chosenClass.id,
          className: chosenClass.name,
          teacherId: chosenClass.teacherId,
          teacherUid: chosenClass.teacherUid || '',
          teacherEmail: chosenClass.teacherEmail,
          startDate,
          monthlySpp: Number(monthlySpp) || 0,
          status,
        },
        initialStudent?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data santri.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-2xl w-full p-6 shadow-lg my-8">
        <div className="flex items-center justify-between pb-4 border-b border-[#EEF2EC]">
          <div>
            <h2 className="text-lg font-bold text-[#46534A]">
              {initialStudent ? 'Edit Data Santri' : 'Tambah Santri Baru'}
            </h2>
            <p className="text-xs text-[#6C7A70] mt-0.5">
              Lengkapi identitas santri dan akun orang tua yang terhubung.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#6C7A70] hover:bg-[#FAFAF6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#F6D6C8] text-[#46534A] text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Photo preview & upload */}
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#FFF8EC] border border-[#F2E6D0]">
            <SafeImage
              src={photoUrl}
              alt={fullName || 'Foto Santri'}
              fallbackText={nickname || fullName || 'SA'}
              className="w-16 h-16 rounded-2xl object-cover shrink-0 text-lg"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#46534A]">Foto Profil Santri</p>
              <p className="text-xs text-[#6C7A70] mb-2">
                Foto akan tampil pada profil anak dan kartu laporan orang tua.
              </p>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#DCE3DA] text-xs font-semibold text-[#46534A] cursor-pointer hover:bg-[#FAFAF6]">
                <Camera className="w-3.5 h-3.5" />
                Pilih Foto Anak
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Nama Lengkap Santri *
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Muhammad Zaidan Al-Fatih"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Nama Panggilan *
              </label>
              <input
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Contoh: Zaidan"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Tempat Lahir
              </label>
              <input
                value={birthPlace}
                onChange={(e) => setBirthPlace(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Tanggal Lahir
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Jenis Kelamin
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Kelas / Kelompok Belajar *
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.teacherName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Nama Ayah
              </label>
              <input
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Nama Ibu
              </label>
              <input
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Nomor WhatsApp Orang Tua
              </label>
              <input
                value={parentWhatsapp}
                onChange={(e) => setParentWhatsapp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Email Google Orang Tua (untuk login) *
              </label>
              <input
                required
                type="email"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                placeholder="bunda@gmail.com"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Tanggal Mulai Belajar
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#46534A] mb-1">
                Nominal SPP Bulanan (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={monthlySpp}
                onChange={(e) => setMonthlySpp(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums focus:outline-none focus:border-[#537A5C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#46534A] mb-1">
              Alamat Lengkap
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm focus:outline-none focus:border-[#537A5C]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#46534A]">Status Santri:</span>
              <div className="flex items-center gap-1 p-1 bg-[#FAFAF6] rounded-xl border border-[#E7ECE5]">
                <button
                  type="button"
                  onClick={() => setStatus('aktif')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    status === 'aktif'
                      ? 'bg-[#DCECE2] text-[#2F3B33]'
                      : 'text-[#6C7A70] hover:text-[#46534A]'
                  }`}
                >
                  Aktif
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('nonaktif')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    status === 'nonaktif'
                      ? 'bg-[#F6D6C8] text-[#46534A]'
                      : 'text-[#6C7A70] hover:text-[#46534A]'
                  }`}
                >
                  Nonaktif
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#DCE3DA] text-sm font-semibold text-[#46534A] hover:bg-[#FAFAF6]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-sm font-bold transition-colors disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Santri'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
