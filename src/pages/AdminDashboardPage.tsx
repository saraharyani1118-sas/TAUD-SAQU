import { useMemo } from 'react';
import {
  Baby,
  BookOpen,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  Images,
  UserCheck,
  UserMinus,
  UserX,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { NavRoute } from '../layouts/DashboardLayout';
import { formatRupiah, formatShortDateId, todayIsoDate } from '../utils/formatters';
import {
  AttendanceMonthlyChart,
  QuranDistributionChart,
  SppSummaryChart,
} from '../components/PastelCharts';
import { SafeImage } from '../components/SafeImage';

interface AdminDashboardPageProps {
  onNavigate: (route: NavRoute) => void;
  onSelectStudent: (studentId: string) => void;
}

export function AdminDashboardPage({
  onNavigate,
  onSelectStudent,
}: AdminDashboardPageProps) {
  const {
    students,
    teachers,
    classes,
    attendanceList,
    payments,
    quranList,
    activities,
    activityPhotos,
    monthlyReports,
  } = useAppData();

  const today = todayIsoDate();

  const studentIdSet = useMemo(() => new Set(students.map((s) => s.id)), [students]);

  const stats = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'aktif').length;
    const todayAtt = attendanceList.filter(
      (a) => a.date === today && studentIdSet.has(a.studentId)
    );
    const hadirToday = todayAtt.filter((a) => a.status === 'Hadir').length;
    const izinToday = todayAtt.filter((a) => a.status === 'Izin').length;
    const absentToday = todayAtt.filter(
      (a) => a.status === 'Sakit' || a.status === 'Alpa'
    ).length;

    const validPayments = payments.filter((p) => studentIdSet.has(p.studentId));
    const paidAmount = validPayments
      .filter((p) => p.status === 'Lunas')
      .reduce((acc, p) => acc + p.amount, 0);
    const pendingAmount = validPayments
      .filter((p) => p.status === 'Menunggu konfirmasi')
      .reduce((acc, p) => acc + p.amount, 0);
    const unpaidAmount = validPayments
      .filter((p) => p.status === 'Belum dibayar' || p.status === 'Terlambat')
      .reduce((acc, p) => acc + p.amount, 0);

    return {
      activeStudents,
      totalTeachers: teachers.length,
      totalClasses: classes.length,
      hadirToday,
      izinToday,
      absentToday,
      paidAmount,
      pendingAmount,
      unpaidAmount,
    };
  }, [students, studentIdSet, teachers, classes, attendanceList, payments, today]);

  const attendanceChartData = useMemo(() => {
    const monthNames = ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const now = new Date();
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('id-ID', { month: 'short' }) || monthNames[5 - i];
      const records = attendanceList.filter(
        (a) => a.date.startsWith(key) && studentIdSet.has(a.studentId)
      );
      result.push({
        label,
        value: records.filter((a) => a.status === 'Hadir').length,
        secondaryValue: records.filter((a) => a.status !== 'Hadir').length,
      });
    }
    return result;
  }, [attendanceList, studentIdSet]);

  const quranDistribution = useMemo(() => {
    const validQuran = quranList.filter((q) => studentIdSet.has(q.studentId));
    const mapCount = (status: string) =>
      validQuran.filter((q) => q.status === status).length;
    return [
      { label: 'Lancar', count: mapCount('Lancar'), color: '#B8CDBB' },
      { label: 'Sudah hafal', count: mapCount('Sudah hafal'), color: '#DCECE2' },
      { label: 'Sedang menghafal', count: mapCount('Sedang menghafal'), color: '#DCEAF4' },
      { label: 'Perlu murojaah', count: mapCount('Perlu murojaah'), color: '#F8E9B0' },
      { label: 'Belum dipelajari', count: mapCount('Belum dipelajari'), color: '#E7E1F2' },
    ];
  }, [quranList, studentIdSet]);

  const kpiCards = [
    {
      label: 'Santri Aktif',
      value: stats.activeStudents,
      sub: `dari ${students.length} terdaftar`,
      icon: Baby,
      bg: 'bg-[#DCECE2]/70 border-[#CBE0D3]',
      onClick: () => onNavigate('students'),
    },
    {
      label: 'Total Pengajar',
      value: stats.totalTeachers,
      sub: 'Ustadzah aktif',
      icon: GraduationCap,
      bg: 'bg-[#E7E1F2]/70 border-[#D9D0EA]',
      onClick: () => onNavigate('teachers'),
    },
    {
      label: 'Total Kelas',
      value: stats.totalClasses,
      sub: 'Halaqah & les sore',
      icon: BookOpen,
      bg: 'bg-[#FFF8EC] border-[#EFE3CB]',
      onClick: () => onNavigate('classes'),
    },
    {
      label: 'Hadir Hari Ini',
      value: stats.hadirToday,
      sub: formatShortDateId(today),
      icon: UserCheck,
      bg: 'bg-[#DCEAF4]/70 border-[#C8DCEB]',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Santri Izin',
      value: stats.izinToday,
      sub: 'Hari ini',
      icon: UserMinus,
      bg: 'bg-[#F8E9B0]/65 border-[#EAD794]',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Sakit / Alpa',
      value: stats.absentToday,
      sub: 'Hari ini',
      icon: UserX,
      bg: 'bg-[#F6D6C8]/65 border-[#EAC0AE]',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'SPP Sudah Dibayar',
      value: formatRupiah(stats.paidAmount),
      sub: 'Status Lunas',
      icon: CreditCard,
      bg: 'bg-[#DCECE2]/65 border-[#CBE0D3]',
      onClick: () => onNavigate('payments'),
    },
    {
      label: 'SPP Belum Dibayar',
      value: formatRupiah(stats.unpaidAmount + stats.pendingAmount),
      sub: `${payments.filter((p) => p.status !== 'Lunas').length} tagihan aktif`,
      icon: CalendarCheck,
      bg: 'bg-[#F3DDE5]/70 border-[#E7C9D4]',
      onClick: () => onNavigate('payments'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* 8 Pastel KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`text-left p-5 rounded-[18px] border transition-transform hover:-translate-y-0.5 ${card.bg}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#5A675E]">{card.label}</span>
                <Icon className="w-4 h-4 text-[#46534A]/80 shrink-0" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#46534A] tabular-nums mt-2 truncate">
                {card.value}
              </p>
              <p className="text-[11px] text-[#6C7A70] mt-1">{card.sub}</p>
            </button>
          );
        })}
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 pastel-card p-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-base font-bold text-[#46534A]">
                Grafik Kehadiran Santri per Bulan
              </h2>
              <p className="text-xs text-[#6C7A70]">
                Rekap kehadiran 6 bulan terakhir seluruh kelas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-semibold text-[#537A5C] hover:underline whitespace-nowrap"
            >
              Lihat Absensi
            </button>
          </div>
          <AttendanceMonthlyChart data={attendanceChartData} />
        </div>

        <div className="lg:col-span-5 pastel-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#46534A]">
                Perkembangan Hafalan Surat
              </h2>
              <p className="text-xs text-[#6C7A70]">
                Distribusi status hafalan santri saat ini
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('quran')}
              className="text-xs font-semibold text-[#537A5C] hover:underline whitespace-nowrap"
            >
              Detail
            </button>
          </div>
          <QuranDistributionChart counts={quranDistribution} />
        </div>
      </section>

      {/* SPP Summary */}
      <section className="pastel-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              Statistik Pembayaran SPP
            </h2>
            <p className="text-xs text-[#6C7A70]">
              Ringkasan tagihan lunas, menunggu konfirmasi, dan belum dibayar
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('payments')}
            className="px-3.5 py-1.5 rounded-xl bg-[#DCECE2] text-xs font-bold text-[#2F3B33] hover:bg-[#cde3d5] whitespace-nowrap self-start sm:self-auto"
          >
            Kelola SPP
          </button>
        </div>
        <SppSummaryChart
          paidAmount={stats.paidAmount}
          pendingAmount={stats.pendingAmount}
          unpaidAmount={stats.unpaidAmount}
        />
      </section>

      {/* Recent Activities Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Santri Baru & Laporan Terbaru */}
        <div className="pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#46534A]">Santri Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="text-xs font-semibold text-[#537A5C] hover:underline"
            >
              Semua Santri
            </button>
          </div>
          {students.length === 0 ? (
            <p className="text-xs text-[#6C7A70]">Belum ada data santri.</p>
          ) : (
            <div className="divide-y divide-[#EFF2ED]">
              {students.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelectStudent(s.id);
                    onNavigate('student-profile');
                  }}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFAF6] px-2 -mx-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={s.photoUrl}
                      alt={s.fullName}
                      fallbackText={s.nickname}
                      className="w-9 h-9 rounded-xl object-cover shrink-0 text-xs"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#46534A] truncate">
                        {s.fullName}
                      </p>
                      <p className="text-xs text-[#6C7A70] truncate">
                        {s.className} · Mulai {formatShortDateId(s.startDate)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#537A5C] shrink-0">
                    Profil
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-[#EFF2ED]">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-[#46534A]">
                Laporan Perkembangan Terbaru
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-semibold text-[#537A5C] hover:underline"
              >
                Buka Laporan
              </button>
            </div>
            {monthlyReports.length === 0 ? (
              <p className="text-xs text-[#6C7A70]">Belum ada laporan tersimpan.</p>
            ) : (
              <div className="space-y-2">
                {monthlyReports.slice(0, 2).map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#FAFAF6] border border-[#EEF2EC]"
                  >
                    <p className="text-xs font-bold text-[#46534A]">
                      {r.studentName} · {r.periodLabel}
                    </p>
                    <p className="text-xs text-[#6C7A70] line-clamp-1 mt-0.5">
                      {r.teacherEvaluation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Dokumentasi Kegiatan & Pembayaran Terbaru */}
        <div className="pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#46534A]">
              Dokumentasi Kegiatan Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="text-xs font-semibold text-[#537A5C] hover:underline"
            >
              Galeri Kegiatan
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="text-xs text-[#6C7A70]">Belum ada dokumentasi kegiatan.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activities.slice(0, 2).map((act) => {
                const thumb = activityPhotos.find((p) => act.photoIds?.includes(p.id));
                return (
                  <div
                    key={act.id}
                    className="rounded-2xl border border-[#EEF2EC] overflow-hidden bg-[#FAFAF6]"
                  >
                    <div className="h-28 bg-[#DCECE2]/40">
                      {thumb ? (
                        <SafeImage
                          src={thumb.photoUrl}
                          alt={act.title}
                          fallbackText={act.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#6C7A70]">
                          <Images className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-bold text-[#46534A] truncate">{act.title}</p>
                      <p className="text-[11px] text-[#6C7A70] truncate mt-0.5">
                        {act.studentName} · {formatShortDateId(act.activityDate)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-3 border-t border-[#EFF2ED]">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-[#46534A]">Pembayaran SPP Terbaru</h3>
              <button
                type="button"
                onClick={() => onNavigate('payments')}
                className="text-xs font-semibold text-[#537A5C] hover:underline"
              >
                Lihat Semua
              </button>
            </div>
            {payments.length === 0 ? (
              <p className="text-xs text-[#6C7A70]">Belum ada tagihan SPP.</p>
            ) : (
              <div className="space-y-2">
                {payments.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 text-xs py-1.5"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#46534A]">{p.studentName}</span>
                      <span className="text-[#6C7A70]"> · {p.monthLabel}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold tabular-nums text-[#46534A]">
                        {formatRupiah(p.amount)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                          p.status === 'Lunas'
                            ? 'bg-[#DCECE2] text-[#2F3B33]'
                            : p.status === 'Menunggu konfirmasi'
                              ? 'bg-[#F8E9B0] text-[#46534A]'
                              : 'bg-[#F6D6C8] text-[#46534A]'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
