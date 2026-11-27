import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Check, Save } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { saveAttendanceBatch } from '../services/firestoreService';
import { ATTENDANCE_STATUSES, Attendance, AttendanceStatus } from '../types';
import { formatDateId, todayIsoDate } from '../utils/formatters';

export function AttendancePage({ selectedStudentId }: { selectedStudentId: string }) {
  const { activeRole, appUser } = useAuth();
  const { scopedStudents, scopedClasses, scopedAttendance } = useAppData();
  const { showToast } = useToast();

  const canEdit = activeRole === 'admin' || activeRole === 'teacher';
  const [selectedDate, setSelectedDate] = useState(todayIsoDate());
  const [selectedClassId, setSelectedClassId] = useState('all');
  const [recapRange, setRecapRange] = useState<'weekly' | 'monthly'>('monthly');
  const [saving, setSaving] = useState(false);

  const [draftMap, setDraftMap] = useState<
    Record<string, { status: AttendanceStatus; reason: string }>
  >({});

  const targetStudents = useMemo(() => {
    return scopedStudents.filter(
      (s) => s.status === 'aktif' && (selectedClassId === 'all' || s.classId === selectedClassId)
    );
  }, [scopedStudents, selectedClassId]);

  const existingForDate = useMemo(() => {
    const map: Record<string, Attendance> = {};
    scopedAttendance
      .filter((a) => a.date === selectedDate)
      .forEach((a) => {
        map[a.studentId] = a;
      });
    return map;
  }, [scopedAttendance, selectedDate]);

  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; reason: string }> = {};
    targetStudents.forEach((s) => {
      const existing = existingForDate[s.id];
      next[s.id] = {
        status: existing?.status || 'Hadir',
        reason: existing?.reason || '',
      };
    });
    setDraftMap(next);
  }, [targetStudents, existingForDate]);

  const handleSaveAll = async () => {
    if (targetStudents.length === 0) return;
    setSaving(true);
    try {
      const entries = targetStudents.map((s) => ({
        studentId: s.id,
        studentName: s.fullName,
        classId: s.classId,
        className: s.className,
        teacherUid: s.teacherUid || '',
        teacherEmail: s.teacherEmail,
        parentUid: s.parentUid || '',
        parentEmail: s.parentEmail,
        date: selectedDate,
        status: draftMap[s.id]?.status || 'Hadir',
        reason: draftMap[s.id]?.reason || '',
        recordedBy: appUser?.displayName || 'Ustadzah',
      }));
      await saveAttendanceBatch(entries, existingForDate);
      showToast(`Absensi tanggal ${formatDateId(selectedDate)} berhasil disimpan.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan absensi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Recap computation
  const recapData = useMemo(() => {
    const now = new Date();
    const daysLimit = recapRange === 'weekly' ? 7 : 30;
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - daysLimit);
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    const studentsToShow =
      activeRole === 'parent'
        ? scopedStudents.filter((s) => !selectedStudentId || s.id === selectedStudentId)
        : targetStudents;

    return studentsToShow.map((st) => {
      const records = scopedAttendance.filter(
        (a) => a.studentId === st.id && a.date >= cutoffIso
      );
      const hadir = records.filter((r) => r.status === 'Hadir').length;
      const izin = records.filter((r) => r.status === 'Izin').length;
      const sakit = records.filter((r) => r.status === 'Sakit').length;
      const alpa = records.filter((r) => r.status === 'Alpa').length;
      const pct = records.length > 0 ? Math.round((hadir / records.length) * 100) : 100;
      return { student: st, total: records.length, hadir, izin, sakit, alpa, pct };
    });
  }, [scopedAttendance, scopedStudents, targetStudents, recapRange, activeRole, selectedStudentId]);

  const parentHistory = useMemo(() => {
    return scopedAttendance
      .filter((a) => !selectedStudentId || a.studentId === selectedStudentId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [scopedAttendance, selectedStudentId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pastel-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#DCEAF4] text-[#2F3E4A] flex items-center justify-center shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              {canEdit ? 'Input & Rekap Absensi Santri' : 'Riwayat Kehadiran Ananda'}
            </h2>
            <p className="text-xs text-[#6C7A70]">
              {canEdit
                ? 'Catat kehadiran seluruh santri dalam satu halaman berdasarkan kelas dan tanggal'
                : 'Pantau catatan kehadiran harian dan persentase keaktifan anak di sekolah'}
            </p>
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-bold text-[#46534A]"
            />
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              aria-label="Filter kelas"
              className="px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-bold text-[#46534A]"
            >
              <option value="all">Semua Kelas</option>
              {scopedClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || targetStudents.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold whitespace-nowrap disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Absensi'}
            </button>
          </div>
        )}
      </div>

      {/* Bulk Attendance Form for Admin/Teacher */}
      {canEdit && (
        <section className="pastel-card overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FFF8EC] border-b border-[#EEF2EC] flex items-center justify-between">
            <span className="text-xs font-bold text-[#46534A]">
              Daftar Hadir Tanggal {formatDateId(selectedDate)} ({targetStudents.length} santri)
            </span>
            <button
              type="button"
              onClick={() => {
                const allHadir: Record<string, { status: AttendanceStatus; reason: string }> = {};
                targetStudents.forEach((s) => {
                  allHadir[s.id] = { status: 'Hadir', reason: '' };
                });
                setDraftMap(allHadir);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#537A5C] hover:underline"
            >
              <Check className="w-3.5 h-3.5" />
              Tandai Semua Hadir
            </button>
          </div>

          {targetStudents.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6C7A70]">
              Tidak ada santri aktif pada kelas ini.
            </p>
          ) : (
            <div className="divide-y divide-[#EFF2ED]">
              {targetStudents.map((st) => {
                const entry = draftMap[st.id] || { status: 'Hadir', reason: '' };
                return (
                  <div
                    key={st.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#46534A]">{st.fullName}</p>
                      <p className="text-xs text-[#6C7A70]">{st.className}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAFAF6] border border-[#E7ECE5]">
                        {ATTENDANCE_STATUSES.map((stOpt) => {
                          const active = entry.status === stOpt;
                          const activeCls =
                            stOpt === 'Hadir'
                              ? 'bg-[#DCECE2] text-[#2F3B33]'
                              : stOpt === 'Izin'
                                ? 'bg-[#F8E9B0] text-[#46534A]'
                                : 'bg-[#F6D6C8] text-[#46534A]';
                          return (
                            <button
                              key={stOpt}
                              type="button"
                              onClick={() =>
                                setDraftMap((prev) => ({
                                  ...prev,
                                  [st.id]: { ...entry, status: stOpt },
                                }))
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                                active ? activeCls : 'text-[#6C7A70] hover:text-[#46534A]'
                              }`}
                            >
                              {stOpt}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        value={entry.reason}
                        onChange={(e) =>
                          setDraftMap((prev) => ({
                            ...prev,
                            [st.id]: { ...entry, reason: e.target.value },
                          }))
                        }
                        placeholder="Catatan alasan (jika izin/sakit)..."
                        className="w-full sm:w-56 px-3 py-1.5 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Weekly / Monthly Recap Table */}
      <section className="pastel-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#46534A]">
              Rekap &amp; Persentase Kehadiran
            </h3>
            <p className="text-xs text-[#6C7A70]">Ringkasan kehadiran mingguan dan bulanan</p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAFAF6] border border-[#E7ECE5]">
            <button
              type="button"
              onClick={() => setRecapRange('weekly')}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                recapRange === 'weekly' ? 'bg-[#DCECE2] text-[#2F3B33]' : 'text-[#6C7A70]'
              }`}
            >
              7 Hari Terakhir
            </button>
            <button
              type="button"
              onClick={() => setRecapRange('monthly')}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                recapRange === 'monthly' ? 'bg-[#DCECE2] text-[#2F3B33]' : 'text-[#6C7A70]'
              }`}
            >
              30 Hari Terakhir
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FFF8EC] border-b border-[#EEF2EC] text-[#5A675E] font-bold">
                <th className="py-2.5 px-3">Nama Santri</th>
                <th className="py-2.5 px-3 text-right">Hadir</th>
                <th className="py-2.5 px-3 text-right">Izin</th>
                <th className="py-2.5 px-3 text-right">Sakit</th>
                <th className="py-2.5 px-3 text-right">Alpa</th>
                <th className="py-2.5 px-3 text-right">Persentase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2ED]">
              {recapData.map((r) => (
                <tr key={r.student.id}>
                  <td className="py-2.5 px-3 font-bold text-[#46534A]">{r.student.fullName}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#2F3B33] font-semibold">
                    {r.hadir}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{r.izin}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{r.sakit}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{r.alpa}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#537A5C]">
                    {r.pct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Parent Detailed Daily History */}
      {activeRole === 'parent' && (
        <section className="pastel-card p-5 space-y-3">
          <h3 className="text-base font-bold text-[#46534A]">Catatan Harian Terbaru</h3>
          {parentHistory.length === 0 ? (
            <p className="text-xs text-[#6C7A70]">Belum ada catatan absensi harian.</p>
          ) : (
            <div className="divide-y divide-[#EFF2ED]">
              {parentHistory.map((att) => (
                <div key={att.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#46534A] tabular-nums">
                      {formatDateId(att.date)}
                    </p>
                    {att.reason && (
                      <p className="text-[11px] text-[#6C7A70]">Alasan: {att.reason}</p>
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
        </section>
      )}
    </div>
  );
}
