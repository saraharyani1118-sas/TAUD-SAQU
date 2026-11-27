import React, { useEffect, useState } from 'react';
import { Save, Settings } from 'lucide-react';
import { useAppData } from '../hooks/useAppData';
import { useToast } from '../hooks/useToast';
import { saveSchoolSettings } from '../services/firestoreService';

export function SettingsPage() {
  const { settings } = useAppData();
  const { showToast } = useToast();

  const [institutionName, setInstitutionName] = useState('TAUD SAQU ANNAHL');
  const [academicYear, setAcademicYear] = useState('2026/2027');
  const [defaultMonthlySpp, setDefaultMonthlySpp] = useState(350000);
  const [defaultDueDay, setDefaultDueDay] = useState(10);
  const [bankAccountInfo, setBankAccountInfo] = useState(
    'Bank Syariah Indonesia (BSI) 7148892011 a.n. Yayasan TAUD SAQU ANNAHL'
  );
  const [adminWhatsapp, setAdminWhatsapp] = useState('081288994455');
  const [address, setAddress] = useState(
    'Jl. Madinah Asri No. 14, Kel. Sukamaju, Kec. Cilodong, Depok'
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setInstitutionName(settings.institutionName);
    setAcademicYear(settings.academicYear);
    setDefaultMonthlySpp(settings.defaultMonthlySpp);
    setDefaultDueDay(settings.defaultDueDay);
    setBankAccountInfo(settings.bankAccountInfo);
    setAdminWhatsapp(settings.adminWhatsapp);
    setAddress(settings.address);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSchoolSettings({
        id: 'school',
        institutionName,
        academicYear,
        defaultMonthlySpp,
        defaultDueDay,
        bankAccountInfo,
        adminWhatsapp,
        address,
      });
      showToast('Pengaturan lembaga berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pastel-card p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-[#EEF2EC]">
          <div className="w-10 h-10 rounded-2xl bg-[#DCECE2] text-[#2F3B33] flex items-center justify-center">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#46534A]">
              Pengaturan Lembaga TAUD SAQU ANNAHL
            </h2>
            <p className="text-xs text-[#6C7A70]">
              Informasi tahun ajaran, default SPP bulanan, dan rekening pembayaran
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Lembaga</label>
              <input
                required
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tahun Ajaran</label>
              <input
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Default Nominal SPP (Rp)</label>
              <input
                type="number"
                min={0}
                value={defaultMonthlySpp}
                onChange={(e) => setDefaultMonthlySpp(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Tanggal Jatuh Tempo SPP (1–28)
              </label>
              <input
                type="number"
                min={1}
                max={28}
                value={defaultDueDay}
                onChange={(e) => setDefaultDueDay(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">WhatsApp Admin</label>
              <input
                value={adminWhatsapp}
                onChange={(e) => setAdminWhatsapp(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Info Rekening Transfer SPP</label>
              <input
                value={bankAccountInfo}
                onChange={(e) => setBankAccountInfo(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Alamat Lembaga</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE3DA] bg-[#FAFAF6] text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] text-xs font-bold"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
