import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, CreditCard, Plus, Trash2, Upload, X } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  deletePayment,
  savePayment,
  submitParentPaymentProof,
} from '../services/firestoreService';
import { uploadImageResilient } from '../services/storageService';
import { PAYMENT_STATUSES, Payment, PaymentStatus } from '../types';
import {
  currentMonthKey,
  formatRupiah,
  formatShortDateId,
  monthKeyToLabel,
  todayIsoDate,
} from '../utils/formatters';
import { compressImageToDataUrl } from '../utils/imageUtils';
import { ConfirmModal } from '../components/ConfirmModal';

export function PaymentsPage() {
  const { activeRole } = useAuth();
  const { scopedStudents, scopedPayments, settings } = useAppData();
  const { showToast } = useToast();

  const isAdmin = activeRole === 'admin';
  const [monthFilter, setMonthFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [saving, setSaving] = useState(false);

  // Admin Create/Edit Bill Modal
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<Payment | null>(null);
  const [studentId, setStudentId] = useState('');
  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [amount, setAmount] = useState(350000);
  const [dueDate, setDueDate] = useState(`${currentMonthKey()}-10`);
  const [status, setStatus] = useState<PaymentStatus>('Belum dibayar');
  const [paymentMethod, setPaymentMethod] = useState('Transfer BSI');
  const [paidDate, setPaidDate] = useState('');
  const [note, setNote] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);

  // Parent Upload Proof Modal
  const [parentProofTarget, setParentProofTarget] = useState<Payment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);

  const monthOptions = useMemo(() => {
    const keys = Array.from(new Set(scopedPayments.map((p) => p.monthKey))).sort().reverse();
    return keys;
  }, [scopedPayments]);

  const filtered = useMemo(() => {
    return scopedPayments
      .filter((p) => monthFilter === 'all' || p.monthKey === monthFilter)
      .filter((p) => statusFilter === 'all' || p.status === statusFilter)
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [scopedPayments, monthFilter, statusFilter]);

  const recap = useMemo(() => {
    const paid = filtered
      .filter((p) => p.status === 'Lunas')
      .reduce((acc, p) => acc + p.amount, 0);
    const pending = filtered
      .filter((p) => p.status === 'Menunggu konfirmasi')
      .reduce((acc, p) => acc + p.amount, 0);
    const unpaid = filtered
      .filter((p) => p.status === 'Belum dibayar' || p.status === 'Terlambat')
      .reduce((acc, p) => acc + p.amount, 0);
    return { paid, pending, unpaid };
  }, [filtered]);

  const handleGenerateMonthlyBills = async () => {
    const targetMonth = currentMonthKey();
    const targetLabel = monthKeyToLabel(targetMonth);
    const activeStudents = scopedStudents.filter((s) => s.status === 'aktif');
    const existingKeys = new Set(
      scopedPayments.filter((p) => p.monthKey === targetMonth).map((p) => p.studentId)
    );
    const missing = activeStudents.filter((s) => !existingKeys.has(s.id));

    if (missing.length === 0) {
      showToast(`Seluruh santri aktif sudah memiliki tagihan ${targetLabel}.`, 'info');
      return;
    }

    setSaving(true);
    try {
      const dueDay = String(settings?.defaultDueDay || 10).padStart(2, '0');
      for (const st of missing) {
        await savePayment({
          studentId: st.id,
          studentName: st.fullName,
          className: st.className,
          parentUid: st.parentUid || '',
          parentEmail: st.parentEmail,
          monthLabel: targetLabel,
          monthKey: targetMonth,
          amount: st.monthlySpp || settings?.defaultMonthlySpp || 350000,
          dueDate: `${targetMonth}-${dueDay}`,
          status: 'Belum dibayar',
          paymentMethod: '',
          paidDate: '',
          proofUrl: '',
          note: '',
        });
      }
      showToast(`${missing.length} tagihan SPP ${targetLabel} berhasil dibuat.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat tagihan bulanan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openCreateBill = () => {
    setEditingBill(null);
    const first = scopedStudents[0];
    setStudentId(first?.id || '');
    const mKey = currentMonthKey();
    setMonthKey(mKey);
    setAmount(first?.monthlySpp || settings?.defaultMonthlySpp || 350000);
    setDueDate(`${mKey}-${String(settings?.defaultDueDay || 10).padStart(2, '0')}`);
    setStatus('Belum dibayar');
    setPaymentMethod('Transfer BSI');
    setPaidDate('');
    setNote('');
    setProofUrl('');
    setProofFile(null);
    setBillModalOpen(true);
  };

  const openEditBill = (pay: Payment) => {
    setEditingBill(pay);
    setStudentId(pay.studentId);
    setMonthKey(pay.monthKey);
    setAmount(pay.amount);
    setDueDate(pay.dueDate);
    setStatus(pay.status);
    setPaymentMethod(pay.paymentMethod || 'Transfer BSI');
    setPaidDate(pay.paidDate || '');
    setNote(pay.note || '');
    setProofUrl(pay.proofUrl || '');
    setProofFile(null);
    setBillModalOpen(true);
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofFile(file);
    try {
      const preview = await compressImageToDataUrl(file, 720, 0.72);
      setProofUrl(preview);
    } catch {
      showToast('Gagal membaca file gambar bukti transfer.', 'error');
    }
  };

  const handleSaveBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = scopedStudents.find((s) => s.id === studentId);
    if (!st) return;
    setSaving(true);
    try {
      let finalProof = proofUrl;
      if (proofFile) {
        finalProof = await uploadImageResilient(proofFile, `payments/${st.id}`);
      }
      await savePayment(
        {
          studentId: st.id,
          studentName: st.fullName,
          className: st.className,
          parentUid: st.parentUid || '',
          parentEmail: st.parentEmail,
          monthLabel: monthKeyToLabel(monthKey),
          monthKey,
          amount,
          dueDate,
          status,
          paymentMethod,
          paidDate: status === 'Lunas' ? paidDate || todayIsoDate() : paidDate,
          proofUrl: finalProof,
          note,
        },
        editingBill?.id
      );
      showToast('Data pembayaran SPP berhasil disimpan.', 'success');
      setBillModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pembayaran.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitParentProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentProofTarget) return;
    setSaving(true);
    try {
      let finalProof = proofUrl;
      if (proofFile) {
        finalProof = await uploadImageResilient(
          proofFile,
          `payments/${parentProofTarget.studentId}`
        );
      }
      await submitParentPaymentProof({
        payment: parentProofTarget,
        paymentMethod,
        paidDate: paidDate || todayIsoDate(),
        proofUrl: finalProof,
        note,
      });
      showToast('Bukti transfer terkirim. Menunggu konfirmasi Admin.', 'success');
      setParentProofTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah bukti.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deletePayment(deleteTarget.id);
      showToast('Tagihan SPP berhasil dihapus.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus tagihan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Admin Actions */}
      <div className="pastel-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#DCECE2] text-[#2F3B33] flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              Administrasi &amp; Pembayaran SPP
            </h2>
            <p className="text-xs text-[#6C7A70]">
              {isAdmin
                ? 'Kelola tagihan bulanan, verifikasi bukti transfer, dan rekap pembayaran'
                : 'Lihat tagihan SPP bulanan dan unggah bukti transfer dengan mudah'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter bulan"
            className="px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-bold text-[#46534A]"
          >
            <option value="all">Semua Bulan</option>
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {monthKeyToLabel(m)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
            aria-label="Filter status"
            className="px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-xs font-bold text-[#46534A]"
          >
            <option value="all">Semua Status</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={handleGenerateMonthlyBills}
                disabled={saving}
                className="px-3.5 py-2 rounded-xl bg-[#FFF8EC] border border-[#EFE3CB] text-xs font-bold text-[#46534A] hover:bg-[#f7edd8]"
              >
                Terbitkan Tagihan Bulan Ini
              </button>
              <button
                type="button"
                onClick={openCreateBill}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                Buat Tagihan
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bank Info Banner for Parents */}
      {!isAdmin && settings?.bankAccountInfo && (
        <div className="pastel-card p-4 bg-[#FFF8EC] border-[#EFE3CB] text-xs text-[#46534A]">
          <strong>Rekening Pembayaran Resmi:</strong> {settings.bankAccountInfo} · Konfirmasi
          WhatsApp Admin: {settings.adminWhatsapp}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-[18px] bg-[#DCECE2]/65 border border-[#CBE0D3]">
          <p className="text-xs font-semibold text-[#5A675E]">Total Lunas</p>
          <p className="text-xl font-bold text-[#46534A] tabular-nums mt-1">
            {formatRupiah(recap.paid)}
          </p>
        </div>
        <div className="p-4 rounded-[18px] bg-[#F8E9B0]/65 border border-[#EAD794]">
          <p className="text-xs font-semibold text-[#5A675E]">Menunggu Konfirmasi</p>
          <p className="text-xl font-bold text-[#46534A] tabular-nums mt-1">
            {formatRupiah(recap.pending)}
          </p>
        </div>
        <div className="p-4 rounded-[18px] bg-[#F6D6C8]/65 border border-[#EAC0AE]">
          <p className="text-xs font-semibold text-[#5A675E]">Belum Dibayar / Terlambat</p>
          <p className="text-xl font-bold text-[#46534A] tabular-nums mt-1">
            {formatRupiah(recap.unpaid)}
          </p>
        </div>
      </div>

      {/* Payments Table */}
      <div className="pastel-card overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#6C7A70]">
            Belum ada tagihan SPP yang sesuai dengan filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FFF8EC] border-b border-[#EEF2EC] text-[#5A675E] font-bold">
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Bulan</th>
                  <th className="py-3 px-4">Jatuh Tempo</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Metode / Bukti</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF2ED]">
                {filtered.map((pay) => {
                  const badgeCls =
                    pay.status === 'Lunas'
                      ? 'bg-[#DCECE2] text-[#2F3B33]'
                      : pay.status === 'Menunggu konfirmasi'
                        ? 'bg-[#F8E9B0] text-[#46534A]'
                        : 'bg-[#F6D6C8] text-[#46534A]';

                  return (
                    <tr key={pay.id} className="hover:bg-[#FAFAF6]">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#46534A]">{pay.studentName}</p>
                        <p className="text-[11px] text-[#6C7A70]">{pay.className}</p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#46534A]">{pay.monthLabel}</td>
                      <td className="py-3 px-4 tabular-nums text-[#6C7A70]">
                        {formatShortDateId(pay.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-[#46534A]">
                        {formatRupiah(pay.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2.5 py-1 rounded-lg font-bold ${badgeCls}`}>
                          {pay.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#6C7A70]">
                        <span>{pay.paymentMethod || '-'}</span>
                        {pay.proofUrl && (
                          <a
                            href={pay.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="block text-[11px] font-bold text-[#537A5C] hover:underline"
                          >
                            Lihat Bukti
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isAdmin ? (
                          <div className="inline-flex items-center gap-1.5">
                            {pay.status !== 'Lunas' && (
                              <button
                                type="button"
                                onClick={() =>
                                  savePayment(
                                    {
                                      studentId: pay.studentId,
                                      studentName: pay.studentName,
                                      className: pay.className,
                                      parentUid: pay.parentUid || '',
                                      parentEmail: pay.parentEmail,
                                      monthLabel: pay.monthLabel,
                                      monthKey: pay.monthKey,
                                      amount: pay.amount,
                                      dueDate: pay.dueDate,
                                      status: 'Lunas',
                                      paymentMethod: pay.paymentMethod || 'Transfer Bank',
                                      paidDate: pay.paidDate || todayIsoDate(),
                                      proofUrl: pay.proofUrl || '',
                                      note: pay.note || 'Dikonfirmasi Admin',
                                    },
                                    pay.id
                                  ).then(() =>
                                    showToast(`SPP ${pay.studentName} ditandai Lunas.`, 'success')
                                  )
                                }
                                title="Konfirmasi Lunas"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#DCECE2] text-[#2F3B33] font-bold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Lunas
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditBill(pay)}
                              className="px-2.5 py-1.5 rounded-xl bg-[#FFF8EC] text-[#46534A] font-bold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(pay)}
                              className="p-1.5 rounded-xl bg-[#F6D6C8]/70 text-[#46534A]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          pay.status !== 'Lunas' && (
                            <button
                              type="button"
                              onClick={() => {
                                setParentProofTarget(pay);
                                setPaymentMethod('Transfer BSI');
                                setPaidDate(todayIsoDate());
                                setProofUrl(pay.proofUrl || '');
                                setProofFile(null);
                                setNote('');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#B8CDBB] text-[#2F3B33] font-bold"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              Unggah Bukti
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Create / Edit Bill Modal */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-lg w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                {editingBill ? 'Kelola Pembayaran SPP' : 'Buat Tagihan SPP'}
              </h3>
              <button
                type="button"
                onClick={() => setBillModalOpen(false)}
                className="p-1.5 rounded-xl text-[#6C7A70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBill} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Santri *</label>
                <select
                  disabled={Boolean(editingBill)}
                  value={studentId}
                  onChange={(e) => {
                    setStudentId(e.target.value);
                    const st = scopedStudents.find((s) => s.id === e.target.value);
                    if (st) setAmount(st.monthlySpp);
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                >
                  {scopedStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Bulan Tagihan</label>
                  <input
                    type="month"
                    value={monthKey}
                    onChange={(e) => setMonthKey(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nominal (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Jatuh Tempo</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status Pembayaran</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Metode Pembayaran</label>
                  <input
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    placeholder="Transfer BSI / Tunai"
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Bayar</label>
                  <input
                    type="date"
                    value={paidDate}
                    onChange={(e) => setPaidDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Catatan</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFF8EC] border border-[#EFE3CB] text-xs font-bold cursor-pointer">
                  <Camera className="w-4 h-4" />
                  Unggah Bukti Pembayaran
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProofFileChange}
                    className="hidden"
                  />
                </label>
                {proofUrl && (
                  <img
                    src={proofUrl}
                    alt="Preview bukti"
                    className="mt-2 h-28 rounded-xl border border-[#E7ECE5] object-cover"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBillModalOpen(false)}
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

      {/* Parent Proof Upload Modal */}
      {parentProofTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E7ECE5] rounded-[20px] max-w-md w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
              <h3 className="text-base font-bold text-[#46534A]">
                Unggah Bukti Transfer SPP
              </h3>
              <button
                type="button"
                onClick={() => setParentProofTarget(null)}
                className="p-1.5 rounded-xl text-[#6C7A70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitParentProof} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[#FFF8EC] text-xs">
                <p className="font-bold text-[#46534A]">
                  {parentProofTarget.studentName} · {parentProofTarget.monthLabel}
                </p>
                <p className="text-sm font-bold text-[#537A5C] tabular-nums mt-0.5">
                  {formatRupiah(parentProofTarget.amount)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Metode Pembayaran</label>
                <input
                  required
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  placeholder="Transfer Bank BSI / Tunai"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Tanggal Transfer</label>
                <input
                  required
                  type="date"
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#DCEAF4] text-[#2F3E4A] text-xs font-bold cursor-pointer">
                  <Camera className="w-4 h-4" />
                  Pilih Foto Bukti Transfer *
                  <input
                    required={!proofUrl}
                    type="file"
                    accept="image/*"
                    onChange={handleProofFileChange}
                    className="hidden"
                  />
                </label>
                {proofUrl && (
                  <img
                    src={proofUrl}
                    alt="Preview bukti transfer"
                    className="mt-2.5 h-36 rounded-xl border border-[#E7ECE5] object-cover"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Catatan (opsional)</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Transfer a.n. ..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setParentProofTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[#DCE3DA] text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#B8CDBB] text-[#2F3B33] text-xs font-bold"
                >
                  {saving ? 'Mengirim...' : 'Kirim Konfirmasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Tagihan SPP?"
        description={`Hapus tagihan SPP ${deleteTarget?.studentName} (${deleteTarget?.monthLabel})?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
