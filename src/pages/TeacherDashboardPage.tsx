import { useMemo } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  Clock,
  HeartHandshake,
  Images,
  Sparkles,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { NavRoute } from '../layouts/DashboardLayout';
import { todayIsoDate } from '../utils/formatters';
import { SafeImage } from '../components/SafeImage';

interface TeacherDashboardPageProps {
  onNavigate: (route: NavRoute) => void;
  onSelectStudent: (studentId: string) => void;
}

export function TeacherDashboardPage({
  onNavigate,
  onSelectStudent,
}: TeacherDashboardPageProps) {
  const { appUser } = useAuth();
  const {
    scopedStudents,
    scopedClasses,
    scopedAttendance,
    scopedQuran,
    scopedIqra,
  } = useAppData();

  const today = todayIsoDate();

  const needingAttendance = useMemo(() => {
    const attendedIds = new Set(
      scopedAttendance.filter((a) => a.date === today).map((a) => a.studentId)
    );
    return scopedStudents.filter((s) => !attendedIds.has(s.id));
  }, [scopedStudents, scopedAttendance, today]);

  const needingProgress = useMemo(() => {
    return scopedStudents.filter(
      (s) =>
        !scopedQuran.some((q) => q.studentId === s.id) ||
        !scopedIqra.some((iq) => iq.studentId === s.id)
    );
  }, [scopedStudents, scopedQuran, scopedIqra]);

  return (
    <div className="space-y-6">
      {/* Greeting + Quick Actions */}
      <section className="pastel-card p-6 bg-[#FFF8EC]/80 border-[#EFE3CB] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold text-[#537A5C]">Portal Ustadzah &amp; Pengajar</p>
          <h2 className="text-xl font-bold text-[#46534A] mt-1">
            Assalamu&apos;alaikum, {appUser?.displayName}
          </h2>
          <p className="text-sm text-[#6C7A70] mt-1">
            Anda mendampingi {scopedStudents.length} santri di {scopedClasses.length} kelompok
            belajar hari ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('quran')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold transition-colors"
          >
            <BookOpenCheck className="w-4 h-4" />
            Input Perkembangan
          </button>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DCEAF4] hover:bg-[#cbdfee] text-[#2F3E4A] text-xs font-bold transition-colors"
          >
            <CalendarCheck className="w-4 h-4" />
            Isi Absensi Hari Ini
          </button>
          <button
            type="button"
            onClick={() => onNavigate('activities')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E7E1F2] hover:bg-[#dad1ea] text-[#46534A] text-xs font-bold transition-colors"
          >
            <Images className="w-4 h-4" />
            Unggah Foto Kegiatan
          </button>
        </div>
      </section>

      {/* Jadwal Pembelajaran & Aktivitas Perlu Diperbarui */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#46534A]">Jadwal Pembelajaran Kelas</h3>
            <Clock className="w-4 h-4 text-[#537A5C]" />
          </div>
          {scopedClasses.length === 0 ? (
            <p className="text-xs text-[#6C7A70]">Belum ada kelas yang ditugaskan.</p>
          ) : (
            <div className="space-y-3">
              {scopedClasses.map((cls) => (
                <div
                  key={cls.id}
                  className="p-4 rounded-2xl bg-[#DCECE2]/45 border border-[#DCECE2]"
                >
                  <p className="text-sm font-bold text-[#46534A]">{cls.name}</p>
                  <p className="text-xs text-[#6C7A70] mt-1">
                    {cls.level} · {cls.schedule}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('iqra')}
              className="p-3.5 rounded-2xl bg-[#FFF8EC] border border-[#EFE3CB] text-left hover:bg-[#fdf2dc] transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#537A5C] mb-1.5" />
              <p className="text-xs font-bold text-[#46534A]">Input Iqra 1-6</p>
              <p className="text-[11px] text-[#6C7A70]">Catat halaman baca</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tarbiyyah')}
              className="p-3.5 rounded-2xl bg-[#F3DDE5]/55 border border-[#EAD0DA] text-left hover:bg-[#eed3dd] transition-colors"
            >
              <HeartHandshake className="w-4 h-4 text-[#46534A] mb-1.5" />
              <p className="text-xs font-bold text-[#46534A]">Nilai Tarbiyyah</p>
              <p className="text-[11px] text-[#6C7A70]">Adab &amp; pembiasaan</p>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#46534A]">
              Aktivitas yang Perlu Diperbarui
            </h3>
            <Sparkles className="w-4 h-4 text-[#537A5C]" />
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-[#F8E9B0]/45 border border-[#EAD794] flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#46534A]">
                  Absensi Hari Ini ({needingAttendance.length} santri belum diabsen)
                </p>
                <p className="text-xs text-[#6C7A70] mt-0.5">
                  {needingAttendance.length === 0
                    ? 'Alhamdulillah, seluruh santri hari ini sudah tercatat absensinya.'
                    : `Belum tercatat: ${needingAttendance.map((s) => s.nickname).join(', ')}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#DCE3DA] text-xs font-bold text-[#46534A] shrink-0"
              >
                Isi Absensi
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#DCEAF4]/55 border border-[#C8DCEB] flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#46534A]">
                  Catatan Hafalan &amp; Iqra ({needingProgress.length} santri)
                </p>
                <p className="text-xs text-[#6C7A70] mt-0.5">
                  {needingProgress.length === 0
                    ? 'Seluruh santri sudah memiliki catatan hafalan dan Iqra.'
                    : `Perlu catatan awal: ${needingProgress.map((s) => s.nickname).join(', ')}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('quran')}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#DCE3DA] text-xs font-bold text-[#46534A] shrink-0"
              >
                Input
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Daftar Santri yang Diajar */}
      <section className="pastel-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#46534A]">Daftar Santri yang Diajar</h3>
            <p className="text-xs text-[#6C7A70]">
              Klik nama santri untuk membuka riwayat perkembangan lengkap
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('students')}
            className="text-xs font-semibold text-[#537A5C] hover:underline"
          >
            Lihat Semua
          </button>
        </div>

        {scopedStudents.length === 0 ? (
          <p className="text-sm text-[#6C7A70] py-6 text-center">
            Belum ada santri yang ditugaskan kepada Anda.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {scopedStudents.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  onSelectStudent(st.id);
                  onNavigate('student-profile');
                }}
                className="p-4 rounded-2xl border border-[#E7ECE5] bg-[#FAFAF6] hover:bg-[#DCECE2]/35 text-left flex items-center gap-3.5 transition-colors"
              >
                <SafeImage
                  src={st.photoUrl}
                  alt={st.fullName}
                  fallbackText={st.nickname}
                  className="w-12 h-12 rounded-2xl object-cover shrink-0 text-sm"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#46534A] truncate">{st.fullName}</p>
                  <p className="text-xs text-[#6C7A70] truncate">{st.className}</p>
                  <p className="text-[11px] text-[#537A5C] font-semibold mt-1">
                    Buka Profil Santri
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
