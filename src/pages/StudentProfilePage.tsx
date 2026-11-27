import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  CreditCard,
  HeartHandshake,
  Images,
  MessageCircle,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { TARBIYYAH_SCALE_LABELS } from '../types';
import {
  formatDateId,
  formatRupiah,
  formatShortDateId,
  formatWhatsappHref,
} from '../utils/formatters';
import { SafeImage } from '../components/SafeImage';

interface StudentProfilePageProps {
  studentId: string;
  onSelectStudent: (id: string) => void;
  onBack: () => void;
}

type ProfileTab =
  | 'hafalan'
  | 'iqra'
  | 'tarbiyyah'
  | 'aktivitas'
  | 'absensi'
  | 'spp';

export function StudentProfilePage({
  studentId,
  onSelectStudent,
  onBack,
}: StudentProfilePageProps) {
  const { activeRole } = useAuth();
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

  const [tab, setTab] = useState<ProfileTab>('hafalan');

  const student =
    scopedStudents.find((s) => s.id === studentId) || scopedStudents[0] || null;

  const data = useMemo(() => {
    if (!student) return null;
    return {
      quran: scopedQuran.filter((q) => q.studentId === student.id),
      iqra: scopedIqra
        .filter((iq) => iq.studentId === student.id)
        .sort((a, b) => b.learningDate.localeCompare(a.learningDate)),
      tarbiyyah: scopedTarbiyyah
        .filter((t) => t.studentId === student.id)
        .sort((a, b) => b.assessmentDate.localeCompare(a.assessmentDate)),
      activities: scopedActivities
        .filter((a) => a.studentId === student.id)
        .sort((a, b) => b.activityDate.localeCompare(a.activityDate)),
      photos: scopedPhotos.filter((p) => p.studentId === student.id),
      attendance: scopedAttendance
        .filter((a) => a.studentId === student.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
      payments: scopedPayments.filter((p) => p.studentId === student.id),
    };
  }, [
    student,
    scopedQuran,
    scopedIqra,
    scopedTarbiyyah,
    scopedActivities,
    scopedPhotos,
    scopedAttendance,
    scopedPayments,
  ]);

  if (!student || !data) {
    return (
      <div className="pastel-card p-8 text-center space-y-3">
        <p className="text-base font-bold text-[#46534A]">Data santri tidak ditemukan</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[#B8CDBB] text-xs font-bold text-[#2F3B33]"
        >
          Kembali
        </button>
      </div>
    );
  }

  const tabs: { id: ProfileTab; label: string; icon: typeof BookOpenCheck }[] = [
    { id: 'hafalan', label: 'Hafalan Surat', icon: BookOpenCheck },
    { id: 'iqra', label: 'Iqra', icon: BookOpen },
    { id: 'tarbiyyah', label: 'Tarbiyyah', icon: HeartHandshake },
    { id: 'aktivitas', label: 'Dokumentasi', icon: Images },
    { id: 'absensi', label: 'Absensi', icon: CalendarCheck },
    ...(activeRole !== 'teacher'
      ? [{ id: 'spp' as ProfileTab, label: 'Pembayaran SPP', icon: CreditCard }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E7ECE5] text-xs font-bold text-[#46534A] hover:bg-[#FFF8EC]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>

        {scopedStudents.length > 1 && (
          <select
            value={student.id}
            onChange={(e) => onSelectStudent(e.target.value)}
            aria-label="Pilih santri"
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E7ECE5] text-xs font-bold text-[#46534A]"
          >
            {scopedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Biodata Header Card */}
      <section className="pastel-card p-6 bg-[#FFF8EC]/70 border-[#EFE3CB]">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <SafeImage
            src={student.photoUrl}
            alt={student.fullName}
            fallbackText={student.nickname}
            className="w-24 h-24 rounded-[22px] object-cover border-2 border-white shadow-sm shrink-0 text-2xl"
          />

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
            <div>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-bold mb-1.5 ${
                  student.status === 'aktif'
                    ? 'bg-[#DCECE2] text-[#2F3B33]'
                    : 'bg-[#F6D6C8] text-[#46534A]'
                }`}
              >
                Santri {student.status}
              </span>
              <h2 className="text-xl font-bold text-[#46534A]">{student.fullName}</h2>
              <p className="text-xs text-[#6C7A70] mt-0.5">
                Panggilan: {student.nickname} · {student.gender}
              </p>
            </div>

            <div className="space-y-1 text-xs">
              <p className="text-[#6C7A70]">
                Kelas: <strong className="text-[#46534A]">{student.className}</strong>
              </p>
              <p className="text-[#6C7A70]">
                TTL:{' '}
                <strong className="text-[#46534A]">
                  {student.birthPlace}, {formatDateId(student.birthDate)}
                </strong>
              </p>
              <p className="text-[#6C7A70]">
                Mulai Belajar:{' '}
                <strong className="text-[#46534A]">{formatDateId(student.startDate)}</strong>
              </p>
            </div>

            <div className="space-y-1 text-xs">
              <p className="text-[#6C7A70]">
                Ayah &amp; Ibu:{' '}
                <strong className="text-[#46534A]">
                  {student.fatherName} &amp; {student.motherName}
                </strong>
              </p>
              <p className="text-[#6C7A70]">Alamat: {student.address || '-'}</p>
              {student.parentWhatsapp && (
                <a
                  href={formatWhatsappHref(student.parentWhatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-xl bg-[#DCECE2] text-[#2F3B33] font-bold hover:bg-[#cce2d4]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WA {student.parentWhatsapp}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#B8CDBB] text-[#2F3B33]'
                  : 'bg-white border border-[#E7ECE5] text-[#6C7A70] hover:text-[#46534A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <section className="pastel-card p-6">
        {tab === 'hafalan' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#46534A]">Riwayat Hafalan Surat</h3>
            {data.quran.length === 0 ? (
              <p className="text-sm text-[#6C7A70]">Belum ada catatan hafalan surat.</p>
            ) : (
              <div className="space-y-3">
                {data.quran.map((q) => {
                  const pct = Math.round((q.memorizedAyah / Math.max(1, q.totalAyah)) * 100);
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-2xl border border-[#EEF2EC] bg-[#FAFAF6] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#46534A]">
                            QS. {q.surahName} ({q.memorizedAyah}/{q.totalAyah} ayat)
                          </p>
                          <p className="text-xs text-[#6C7A70]">
                            Mulai: {formatShortDateId(q.startDate)}
                            {q.completedDate ? ` · Selesai: ${formatShortDateId(q.completedDate)}` : ''}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#DCECE2] text-xs font-bold text-[#2F3B33]">
                          {q.status}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white border border-[#EEF2EC] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-[#B8CDBB] rounded-full"
                        />
                      </div>
                      {q.teacherNote && (
                        <p className="text-xs text-[#5A675E]">Catatan: {q.teacherNote}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'iqra' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#46534A]">Perkembangan Membaca Iqra</h3>
            {data.iqra.length === 0 ? (
              <p className="text-sm text-[#6C7A70]">Belum ada catatan perkembangan Iqra.</p>
            ) : (
              <div className="space-y-3">
                {data.iqra.map((iq) => {
                  const pct = Math.round(
                    (iq.lastMasteredPage / Math.max(1, iq.totalVolumePages)) * 100
                  );
                  return (
                    <div
                      key={iq.id}
                      className="p-4 rounded-2xl border border-[#EEF2EC] bg-[#FAFAF6] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#46534A]">
                            Iqra Jilid {iq.volume} · Halaman {iq.currentPage}
                          </p>
                          <p className="text-xs text-[#6C7A70]">
                            Dikuasai s.d. hal. {iq.lastMasteredPage} · {formatShortDateId(iq.learningDate)}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#DCEAF4] text-xs font-bold text-[#2F3E4A]">
                          {iq.status}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white border border-[#EEF2EC] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-[#6492B5] rounded-full"
                        />
                      </div>
                      <p className="text-xs text-[#5A675E]">
                        Materi: {iq.material}. Catatan: {iq.teacherNote || '-'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'tarbiyyah' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#46534A]">Penilaian Tarbiyyah</h3>
            {data.tarbiyyah.length === 0 ? (
              <p className="text-sm text-[#6C7A70]">Belum ada penilaian tarbiyyah.</p>
            ) : (
              data.tarbiyyah.map((trb) => (
                <div key={trb.id} className="space-y-3 pb-4 border-b border-[#EEF2EC] last:border-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#46534A]">
                      {trb.periodLabel} ({formatShortDateId(trb.assessmentDate)})
                    </p>
                    <span className="px-3 py-1 rounded-lg bg-[#E7E1F2] text-xs font-bold text-[#46534A] tabular-nums">
                      Skor Rata-rata: {trb.averageScore.toFixed(1)} / 4.0
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {trb.indicators.map((ind) => (
                      <div
                        key={ind.key}
                        className="p-3 rounded-xl bg-[#FAFAF6] border border-[#EEF2EC]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#46534A]">{ind.label}</span>
                          <span className="text-[11px] font-semibold text-[#537A5C] tabular-nums">
                            {ind.score}/4 · {TARBIYYAH_SCALE_LABELS[ind.score]}
                          </span>
                        </div>
                        {ind.note && (
                          <p className="text-[11px] text-[#6C7A70] mt-1">{ind.note}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'aktivitas' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#46534A]">
              Aktivitas Sensorik, Motorik &amp; Galeri Foto
            </h3>
            {data.activities.length === 0 ? (
              <p className="text-sm text-[#6C7A70]">Belum ada dokumentasi aktivitas.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.activities.map((act) => {
                  const actPhotos = data.photos.filter((p) => act.photoIds?.includes(p.id));
                  return (
                    <div
                      key={act.id}
                      className="p-4 rounded-2xl border border-[#EEF2EC] bg-[#FAFAF6] space-y-3"
                    >
                      <div>
                        <p className="text-[11px] font-semibold text-[#537A5C]">
                          {act.category} · {formatShortDateId(act.activityDate)}
                        </p>
                        <h4 className="text-sm font-bold text-[#46534A] mt-0.5">{act.title}</h4>
                        <p className="text-xs text-[#6C7A70] mt-1">{act.observation}</p>
                      </div>
                      {actPhotos.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {actPhotos.map((ph) => (
                            <SafeImage
                              key={ph.id}
                              src={ph.photoUrl}
                              alt={ph.caption}
                              fallbackText={act.title}
                              className="w-full h-28 rounded-xl object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'absensi' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#46534A]">Riwayat Absensi Santri</h3>
            {data.attendance.length === 0 ? (
              <p className="text-sm text-[#6C7A70]">Belum ada riwayat absensi.</p>
            ) : (
              <div className="divide-y divide-[#EFF2ED]">
                {data.attendance.map((att) => (
                  <div key={att.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#46534A] tabular-nums">
                        {formatDateId(att.date)}
                      </p>
                      {att.reason && (
                        <p className="text-[11px] text-[#6C7A70]">Keterangan: {att.reason}</p>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        att.status === 'Hadir'
                          ? 'bg-[#DCECE2] text-[#2F3B33]'
                          : att.status === 'Izin'
                            ? 'bg-[#F8E9B0] text-[#46534A]'
                            : 'bg-[#F6D6C8] text-[#46534A]'
                      }`}
                    >
                      {att.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'spp' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#46534A]">Riwayat Pembayaran SPP</h3>
            {data.payments.length === 0 ? (
              <p className="text-sm text-[#6C7A70]">Belum ada tagihan SPP tercatat.</p>
            ) : (
              <div className="divide-y divide-[#EFF2ED]">
                {data.payments.map((pay) => (
                  <div key={pay.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#46534A]">{pay.monthLabel}</p>
                      <p className="text-xs text-[#6C7A70] tabular-nums">
                        Jatuh tempo {formatShortDateId(pay.dueDate)}
                        {pay.paidDate ? ` · Dibayar ${formatShortDateId(pay.paidDate)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-[#46534A] tabular-nums">
                        {formatRupiah(pay.amount)}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          pay.status === 'Lunas'
                            ? 'bg-[#DCECE2] text-[#2F3B33]'
                            : pay.status === 'Menunggu konfirmasi'
                              ? 'bg-[#F8E9B0] text-[#46534A]'
                              : 'bg-[#F6D6C8] text-[#46534A]'
                        }`}
                      >
                        {pay.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
