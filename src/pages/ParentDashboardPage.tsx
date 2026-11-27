import { useMemo } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  CreditCard,
  FileBarChart,
  HeartHandshake,
  Images,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { NavRoute } from '../layouts/DashboardLayout';
import { formatRupiah, formatShortDateId } from '../utils/formatters';
import { SafeImage } from '../components/SafeImage';

interface ParentDashboardPageProps {
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
  onNavigate: (route: NavRoute) => void;
}

export function ParentDashboardPage({
  selectedStudentId,
  onSelectStudent,
  onNavigate,
}: ParentDashboardPageProps) {
  const { appUser } = useAuth();
  const {
    scopedStudents,
    scopedQuran,
    scopedIqra,
    scopedTarbiyyah,
    scopedActivities,
    scopedPhotos,
    scopedAttendance,
    scopedPayments,
  } = useAppData();

  const child =
    scopedStudents.find((s) => s.id === selectedStudentId) || scopedStudents[0] || null;

  const summary = useMemo(() => {
    if (!child) return null;
    const quran = scopedQuran.filter((q) => q.studentId === child.id);
    const totalAyah = quran.reduce((acc, q) => acc + q.totalAyah, 0);
    const memorizedAyah = quran.reduce((acc, q) => acc + q.memorizedAyah, 0);
    const quranPct = totalAyah > 0 ? Math.round((memorizedAyah / totalAyah) * 100) : 0;

    const iqra = scopedIqra
      .filter((iq) => iq.studentId === child.id)
      .sort((a, b) => b.learningDate.localeCompare(a.learningDate));
    const latestIqra = iqra[0] || null;
    const iqraPct = latestIqra
      ? Math.round((latestIqra.lastMasteredPage / Math.max(1, latestIqra.totalVolumePages)) * 100)
      : 0;

    const tarbiyyah = scopedTarbiyyah
      .filter((t) => t.studentId === child.id)
      .sort((a, b) => b.assessmentDate.localeCompare(a.assessmentDate));
    const latestTarbiyyah = tarbiyyah[0] || null;

    const att = scopedAttendance.filter((a) => a.studentId === child.id);
    const hadirCount = att.filter((a) => a.status === 'Hadir').length;
    const attPct = att.length > 0 ? Math.round((hadirCount / att.length) * 100) : 100;

    const childActivities = scopedActivities
      .filter((a) => a.studentId === child.id)
      .sort((a, b) => b.activityDate.localeCompare(a.activityDate));
    const childPhotos = scopedPhotos.filter((p) => p.studentId === child.id);

    const childPayments = scopedPayments.filter((p) => p.studentId === child.id);
    const unpaidBill = childPayments.find((p) => p.status !== 'Lunas') || childPayments[0] || null;

    return {
      quran,
      quranPct,
      latestIqra,
      iqraPct,
      latestTarbiyyah,
      att,
      hadirCount,
      attPct,
      childActivities,
      childPhotos,
      unpaidBill,
    };
  }, [
    child,
    scopedQuran,
    scopedIqra,
    scopedTarbiyyah,
    scopedAttendance,
    scopedActivities,
    scopedPhotos,
    scopedPayments,
  ]);

  if (!child || !summary) {
    return (
      <div className="pastel-card p-8 text-center space-y-2">
        <h2 className="text-lg font-bold text-[#46534A]">Belum Ada Data Santri Terhubung</h2>
        <p className="text-sm text-[#6C7A70]">
          Akun orang tua Anda belum ditautkan ke data santri. Silakan hubungi Admin TAUD SAQU
          ANNAHL.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Personal Parent Greeting & Child Profile Card */}
      <section className="pastel-card p-6 bg-[#FFF8EC]/80 border-[#EFE3CB]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <SafeImage
              src={child.photoUrl}
              alt={child.fullName}
              fallbackText={child.nickname}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-[20px] object-cover border-2 border-white shadow-sm shrink-0 text-xl"
            />
            <div>
              <p className="text-xs font-semibold text-[#537A5C]">
                Assalamu&apos;alaikum, {appUser?.displayName}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#46534A] mt-0.5">
                {child.fullName}
              </h2>
              <p className="text-xs sm:text-sm text-[#6C7A70] mt-1">
                {child.className} · Panggilan: {child.nickname}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {scopedStudents.length > 1 && (
              <select
                value={child.id}
                onChange={(e) => onSelectStudent(e.target.value)}
                aria-label="Pilih anak"
                className="px-3.5 py-2 rounded-xl bg-white border border-[#DCE3DA] text-xs font-bold text-[#46534A]"
              >
                {scopedStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold transition-colors"
            >
              <FileBarChart className="w-4 h-4" />
              Laporan Perkembangan PDF
            </button>
          </div>
        </div>
      </section>

      {/* Progress Cards: Hafalan, Iqra, Tarbiyyah, Absensi */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('quran')}
          className="text-left p-5 rounded-[18px] bg-[#DCECE2]/60 border border-[#CBE0D3] space-y-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A675E]">Hafalan Surat</span>
            <BookOpenCheck className="w-4 h-4 text-[#537A5C]" />
          </div>
          <p className="text-xl font-bold text-[#46534A] tabular-nums">
            {summary.quran.length} Surat ({summary.quranPct}%)
          </p>
          <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden">
            <div
              style={{ width: `${summary.quranPct}%` }}
              className="h-full bg-[#537A5C] rounded-full"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('iqra')}
          className="text-left p-5 rounded-[18px] bg-[#DCEAF4]/65 border border-[#C8DCEB] space-y-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A675E]">Perkembangan Iqra</span>
            <BookOpen className="w-4 h-4 text-[#43647D]" />
          </div>
          <p className="text-xl font-bold text-[#46534A] tabular-nums">
            {summary.latestIqra
              ? `Iqra ${summary.latestIqra.volume} · Hal. ${summary.latestIqra.currentPage}`
              : 'Belum tercatat'}
          </p>
          <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden">
            <div
              style={{ width: `${summary.iqraPct}%` }}
              className="h-full bg-[#6492B5] rounded-full"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tarbiyyah')}
          className="text-left p-5 rounded-[18px] bg-[#E7E1F2]/65 border border-[#D9D0EA] space-y-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A675E]">Karakter Tarbiyyah</span>
            <HeartHandshake className="w-4 h-4 text-[#5E547A]" />
          </div>
          <p className="text-xl font-bold text-[#46534A] tabular-nums">
            {summary.latestTarbiyyah
              ? `${summary.latestTarbiyyah.averageScore.toFixed(1)} / 4.0`
              : 'Belum dinilai'}
          </p>
          <p className="text-[11px] text-[#6C7A70] truncate">
            {summary.latestTarbiyyah?.periodLabel || 'Pembiasaan adab harian'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="text-left p-5 rounded-[18px] bg-[#F8E9B0]/60 border border-[#EAD794] space-y-3 hover:-translate-y-0.5 transition-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A675E]">Kehadiran Ananda</span>
            <CalendarCheck className="w-4 h-4 text-[#46534A]" />
          </div>
          <p className="text-xl font-bold text-[#46534A] tabular-nums">
            {summary.attPct}% Hadir
          </p>
          <p className="text-[11px] text-[#6C7A70]">
            {summary.hadirCount} dari {summary.att.length} hari tercatat
          </p>
        </button>
      </section>

      {/* Activities + SPP Info */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Activities with Photos */}
        <div className="lg:col-span-8 pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#46534A]">
                Aktivitas &amp; Foto Kegiatan Terbaru
              </h3>
              <p className="text-xs text-[#6C7A70]">
                Dokumentasi sensorik, motorik, dan pembelajaran anak di kelas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="text-xs font-semibold text-[#537A5C] hover:underline"
            >
              Semua Galeri
            </button>
          </div>

          {summary.childActivities.length === 0 ? (
            <p className="text-sm text-[#6C7A70] py-6 text-center">
              Belum ada aktivitas yang didokumentasikan.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {summary.childActivities.slice(0, 4).map((act) => {
                const photo = summary.childPhotos.find((p) => act.photoIds?.includes(p.id));
                return (
                  <div
                    key={act.id}
                    className="rounded-2xl border border-[#E7ECE5] bg-[#FAFAF6] overflow-hidden"
                  >
                    <div className="h-40 bg-[#DCECE2]/40">
                      {photo ? (
                        <SafeImage
                          src={photo.photoUrl}
                          alt={act.title}
                          fallbackText={act.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#6C7A70]">
                          <Images className="w-7 h-7" />
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-1">
                      <p className="text-[11px] font-semibold text-[#537A5C]">
                        {act.category} · {formatShortDateId(act.activityDate)}
                      </p>
                      <h4 className="text-sm font-bold text-[#46534A]">{act.title}</h4>
                      <p className="text-xs text-[#6C7A70] line-clamp-2">{act.observation}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SPP Info & Quick Teacher Notes */}
        <div className="lg:col-span-4 space-y-5">
          <div className="pastel-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#46534A]">Informasi SPP</h3>
              <CreditCard className="w-4 h-4 text-[#537A5C]" />
            </div>

            {summary.unpaidBill ? (
              <div className="p-4 rounded-2xl bg-[#FAFAF6] border border-[#EEF2EC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#6C7A70]">
                    {summary.unpaidBill.monthLabel}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                      summary.unpaidBill.status === 'Lunas'
                        ? 'bg-[#DCECE2] text-[#2F3B33]'
                        : summary.unpaidBill.status === 'Menunggu konfirmasi'
                          ? 'bg-[#F8E9B0] text-[#46534A]'
                          : 'bg-[#F6D6C8] text-[#46534A]'
                    }`}
                  >
                    {summary.unpaidBill.status}
                  </span>
                </div>
                <p className="text-xl font-bold text-[#46534A] tabular-nums">
                  {formatRupiah(summary.unpaidBill.amount)}
                </p>
                <p className="text-xs text-[#6C7A70]">
                  Jatuh tempo: {formatShortDateId(summary.unpaidBill.dueDate)}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('payments')}
                  className="w-full mt-2 px-4 py-2 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold transition-colors"
                >
                  {summary.unpaidBill.status === 'Lunas'
                    ? 'Lihat Riwayat SPP'
                    : 'Bayar / Unggah Bukti'}
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#6C7A70]">Belum ada tagihan SPP bulan ini.</p>
            )}
          </div>

          <div className="pastel-card p-6 space-y-3 bg-[#F3DDE5]/35 border-[#EAD0DA]">
            <h3 className="text-sm font-bold text-[#46534A]">Catatan Pengajar Terbaru</h3>
            <p className="text-xs text-[#5A675E] leading-relaxed">
              {summary.latestTarbiyyah?.summaryNote ||
                summary.latestIqra?.teacherNote ||
                summary.quran[0]?.teacherNote ||
                'Pengajar belum menambahkan catatan terbaru.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
