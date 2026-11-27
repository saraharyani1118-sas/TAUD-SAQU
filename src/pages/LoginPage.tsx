import { useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  HeartHandshake,
  Lock,
  LogIn,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { LoginPortal, useAuth } from '../hooks/useAuth';
import { SafeImage } from '../components/SafeImage';
import loginHeroImg from '../assets/images/login_faceless_hero_v2_1795795305508.jpg';

const PORTAL_CONFIG: {
  id: LoginPortal;
  title: string;
  shortTitle: string;
  desc: string;
  accessNote: string;
  bgClass: string;
  activeBorderClass: string;
  iconColorClass: string;
  icon: typeof Users;
}[] = [
  {
    id: 'parent',
    title: 'Orang Tua / Wali Santri',
    shortTitle: 'Orang Tua',
    desc: 'Pantau hafalan, Iqra, absensi, SPP & laporan anak',
    accessNote: 'Hanya menampilkan data santri yang terhubung dengan email wali.',
    bgClass: 'bg-[#DCEAF4]/70',
    activeBorderClass: 'border-[#5B87A8] ring-2 ring-[#DCEAF4]',
    iconColorClass: 'text-[#43647D]',
    icon: Users,
  },
  {
    id: 'teacher',
    title: 'Pengajar / Ustadzah',
    shortTitle: 'Pengajar',
    desc: 'Input hafalan, Iqra, tarbiyyah, absensi & dokumentasi',
    accessNote: 'Hanya menampilkan kelas dan santri yang diajar oleh pengajar.',
    bgClass: 'bg-[#E7E1F2]/70',
    activeBorderClass: 'border-[#7E6FA8] ring-2 ring-[#E7E1F2]',
    iconColorClass: 'text-[#5E547A]',
    icon: BookOpenCheck,
  },
  {
    id: 'admin',
    title: 'Administrator Lembaga',
    shortTitle: 'Admin',
    desc: 'Kelola santri, pengajar, kelas, SPP & laporan lembaga',
    accessNote: 'Khusus akun Administrator resmi TAUD SAQU ANNAHL.',
    bgClass: 'bg-[#DCECE2]/70',
    activeBorderClass: 'border-[#6D9B77] ring-2 ring-[#DCECE2]',
    iconColorClass: 'text-[#537A5C]',
    icon: ShieldCheck,
  },
];

const ROLE_DISPLAY: Record<string, string> = {
  admin: 'Administrator Lembaga',
  teacher: 'Pengajar / Ustadzah',
  parent: 'Orang Tua / Wali Santri',
};

export function LoginPage() {
  const {
    signInWithGoogle,
    authError,
    firebaseUser,
    actualRole,
    selectedPortal,
    setSelectedPortal,
    portalMismatch,
    switchToRegisteredPortal,
    logout,
  } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  const activePortalMeta =
    PORTAL_CONFIG.find((p) => p.id === selectedPortal) ?? PORTAL_CONFIG[0];

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle(selectedPortal);
    } catch {
      // Error state is handled by AuthContext
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF6] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full bg-white border border-[#E7ECE5] rounded-[24px] overflow-hidden shadow-[0_4px_24px_rgba(70,83,74,0.06)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Editorial Hero Image */}
        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[580px] bg-[#DCECE2]">
          <SafeImage
            src={loginHeroImg}
            alt="Ilustrasi suasana belajar santri TAUD SAQU ANNAHL"
            fallbackText="TAUD SAQU ANNAHL"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2C3A31]/85 via-[#2C3A31]/25 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
            <p className="text-xs font-semibold tracking-wide text-[#DCECE2]">
              Pendidikan Anak Usia Dini &amp; Tahfidz Al-Qur&apos;an
            </p>
            <h2 className="text-xl sm:text-2xl font-bold mt-1 leading-snug">
              Mendampingi Tumbuh Kembang Qur&apos;ani dengan Lembut dan Terukur
            </h2>
          </div>
        </div>

        {/* Right: Role-Specific Login Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6 bg-[#FFF8EC]/40">
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <SafeImage
                src="/src/assets/images/school_emblem_annahl_1795790414962.jpg"
                alt="Emblem TAUD SAQU ANNAHL"
                fallbackText="AN"
                className="w-12 h-12 rounded-2xl object-cover border border-[#E7ECE5] shrink-0"
              />
              <div>
                <h1 className="text-xl font-bold text-[#46534A]">TAUD SAQU ANNAHL</h1>
                <p className="text-xs text-[#6C7A70]">
                  Sistem Monitoring Perkembangan Santri
                </p>
              </div>
            </div>

            {firebaseUser && actualRole === 'guest' ? (
              <div className="p-5 rounded-2xl bg-[#F8E9B0]/60 border border-[#EBD892] space-y-3">
                <h3 className="text-sm font-bold text-[#46534A]">
                  Akun Menunggu Tautan Admin
                </h3>
                <p className="text-xs text-[#5A675E] leading-relaxed">
                  Anda masuk sebagai <strong>{firebaseUser.email}</strong>. Email ini belum
                  terdaftar pada data Pengajar atau Orang Tua Santri. Silakan hubungi Admin
                  TAUD SAQU ANNAHL untuk mendaftarkan email Anda.
                </p>
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2 rounded-xl bg-white border border-[#DCE3DA] text-xs font-bold text-[#46534A] hover:bg-[#FAFAF6]"
                >
                  Ganti Akun Google
                </button>
              </div>
            ) : firebaseUser && portalMismatch ? (
              <div className="p-5 rounded-2xl bg-[#F6D6C8]/65 border border-[#E6B8A5] space-y-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#7A3E2A] shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[#4A2E25]">
                      Akses Portal Ditolak — Peran Tidak Sesuai
                    </h3>
                    <p className="text-xs text-[#5C3A2E] leading-relaxed">
                      Akun <strong>{firebaseUser.email}</strong> terdaftar khusus sebagai{' '}
                      <strong>{ROLE_DISPLAY[actualRole] ?? actualRole}</strong>, sehingga tidak
                      diizinkan masuk ke portal{' '}
                      <strong>{activePortalMeta.title}</strong>.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={switchToRegisteredPortal}
                    className="px-4 py-2.5 rounded-xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-xs font-bold text-[#2F3B33] transition-colors"
                  >
                    Masuk ke Portal {ROLE_DISPLAY[actualRole] ?? actualRole}
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="px-4 py-2.5 rounded-xl bg-white border border-[#DCE3DA] text-xs font-bold text-[#46534A] hover:bg-[#FAFAF6] transition-colors"
                  >
                    Ganti Akun Google
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#46534A]">
                    Pilih Portal Masuk
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6C7A70] mt-1 leading-relaxed">
                    Setiap akun masuk langsung ke portal perannya masing-masing secara terpisah.
                  </p>
                </div>

                {/* Role-Specific Portal Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PORTAL_CONFIG.map((portal) => {
                    const Icon = portal.icon;
                    const isSelected = selectedPortal === portal.id;
                    return (
                      <button
                        key={portal.id}
                        type="button"
                        onClick={() => setSelectedPortal(portal.id)}
                        className={`text-left p-3.5 rounded-2xl border transition-all ${
                          portal.bgClass
                        } ${
                          isSelected
                            ? `${portal.activeBorderClass} shadow-sm`
                            : 'border-[#E7ECE5] opacity-80 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <Icon className={`w-4 h-4 ${portal.iconColorClass}`} />
                          {isSelected && (
                            <CheckCircle2 className={`w-4 h-4 ${portal.iconColorClass}`} />
                          )}
                        </div>
                        <p className="text-xs font-bold text-[#46534A]">{portal.shortTitle}</p>
                        <p className="text-[11px] text-[#5E6B62] mt-1 leading-snug">
                          {portal.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-[#E7ECE5] flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-[#537A5C] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#5A675E] leading-relaxed">
                    <span className="font-bold text-[#46534A]">{activePortalMeta.title}: </span>
                    {activePortalMeta.accessNote}
                  </div>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-[#F6D6C8] text-xs font-medium text-[#4A2E25]">
                    {authError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={signingIn}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#B8CDBB] hover:bg-[#a6bfa9] text-[#2F3B33] font-bold text-sm transition-colors shadow-sm disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" />
                  {signingIn
                    ? 'Memverifikasi Akun...'
                    : `Masuk ke Portal ${activePortalMeta.shortTitle} dengan Google`}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#6C7A70] pt-4 border-t border-[#E7ECE5]">
            <HeartHandshake className="w-3.5 h-3.5 text-[#537A5C] shrink-0" />
            <span>
              Keamanan peran terisolasi: Orang Tua, Pengajar, dan Admin hanya mengakses data sesuai
              otoritas akunnya.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
