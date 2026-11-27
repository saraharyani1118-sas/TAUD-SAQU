import React, { useMemo, useState } from 'react';
import {
  Baby,
  Bell,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileBarChart,
  GraduationCap,
  HeartHandshake,
  Home,
  Images,
  LogOut,
  Menu,
  Palette,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAppData } from '../hooks/useAppData';
import { markAllNotificationsRead, markNotificationRead } from '../services/firestoreService';
import { UserRole } from '../types';
import { SafeImage } from '../components/SafeImage';

export type NavRoute =
  | 'dashboard'
  | 'students'
  | 'student-profile'
  | 'teachers'
  | 'parents'
  | 'classes'
  | 'quran'
  | 'iqra'
  | 'tarbiyyah'
  | 'activities'
  | 'attendance'
  | 'payments'
  | 'reports'
  | 'settings';

interface NavItem {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

interface DashboardLayoutProps {
  currentRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  pageTitle: string;
  children: React.ReactNode;
}

export function DashboardLayout({
  currentRoute,
  onNavigate,
  pageTitle,
  children,
}: DashboardLayoutProps) {
  const { appUser, activeRole, logout } = useAuth();
  const { notifications } = useAppData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [progressExpanded, setProgressExpanded] = useState(true);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const navItems: NavItem[] = useMemo(() => {
    if (activeRole === 'admin') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: Home },
        { id: 'students', label: 'Data Santri', icon: Baby },
        { id: 'teachers', label: 'Data Pengajar', icon: GraduationCap },
        { id: 'parents', label: 'Data Orang Tua', icon: Users },
        { id: 'classes', label: 'Kelas', icon: BookOpen },
        {
          id: 'quran',
          label: 'Perkembangan Santri',
          icon: BookOpenCheck,
          children: [
            { id: 'quran', label: 'Hafalan Surat', icon: BookOpenCheck },
            { id: 'iqra', label: 'Iqra', icon: BookOpen },
            { id: 'tarbiyyah', label: 'Tarbiyyah', icon: HeartHandshake },
            { id: 'activities', label: 'Sensorik & Motorik', icon: Palette },
          ],
        },
        { id: 'attendance', label: 'Absensi', icon: CalendarCheck },
        { id: 'payments', label: 'Pembayaran SPP', icon: CreditCard },
        { id: 'reports', label: 'Laporan', icon: FileBarChart },
        { id: 'settings', label: 'Pengaturan', icon: Settings },
      ];
    }

    if (activeRole === 'teacher') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: Home },
        { id: 'students', label: 'Santri Saya', icon: Baby },
        {
          id: 'quran',
          label: 'Input Perkembangan',
          icon: BookOpenCheck,
          children: [
            { id: 'quran', label: 'Hafalan Surat', icon: BookOpenCheck },
            { id: 'iqra', label: 'Perkembangan Iqra', icon: BookOpen },
            { id: 'tarbiyyah', label: 'Penilaian Tarbiyyah', icon: HeartHandshake },
          ],
        },
        { id: 'attendance', label: 'Absensi', icon: CalendarCheck },
        { id: 'activities', label: 'Dokumentasi Kegiatan', icon: Images },
        { id: 'reports', label: 'Riwayat Laporan', icon: FileBarChart },
      ];
    }

    return [
      { id: 'dashboard', label: 'Dashboard Anak', icon: Home },
      {
        id: 'quran',
        label: 'Perkembangan Anak',
        icon: BookOpenCheck,
        children: [
          { id: 'quran', label: 'Hafalan Surat', icon: BookOpenCheck },
          { id: 'iqra', label: 'Iqra', icon: BookOpen },
          { id: 'tarbiyyah', label: 'Tarbiyyah', icon: HeartHandshake },
        ],
      },
      { id: 'activities', label: 'Aktivitas & Dokumentasi', icon: Images },
      { id: 'attendance', label: 'Absensi', icon: CalendarCheck },
      { id: 'payments', label: 'Pembayaran SPP', icon: CreditCard },
      { id: 'reports', label: 'Laporan Bulanan', icon: FileBarChart },
      { id: 'student-profile', label: 'Profil Anak', icon: UserCheck },
    ];
  }, [activeRole]);

  const mobileTabs: { id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    useMemo(() => {
      if (activeRole === 'admin') {
        return [
          { id: 'dashboard', label: 'Beranda', icon: Home },
          { id: 'students', label: 'Santri', icon: Baby },
          { id: 'quran', label: 'Hafalan', icon: BookOpenCheck },
          { id: 'attendance', label: 'Absensi', icon: CalendarCheck },
          { id: 'payments', label: 'SPP', icon: CreditCard },
        ];
      }
      if (activeRole === 'teacher') {
        return [
          { id: 'dashboard', label: 'Beranda', icon: Home },
          { id: 'students', label: 'Santri', icon: Baby },
          { id: 'quran', label: 'Hafalan', icon: BookOpenCheck },
          { id: 'activities', label: 'Kegiatan', icon: Images },
          { id: 'attendance', label: 'Absensi', icon: CalendarCheck },
        ];
      }
      return [
        { id: 'dashboard', label: 'Beranda', icon: Home },
        { id: 'quran', label: 'Hafalan', icon: BookOpenCheck },
        { id: 'activities', label: 'Galeri', icon: Images },
        { id: 'payments', label: 'SPP', icon: CreditCard },
        { id: 'reports', label: 'Laporan', icon: FileBarChart },
      ];
    }, [activeRole]);

  const handleSelectNav = (route: NavRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const roleLabels: Record<UserRole, string> = {
    admin: 'Admin',
    teacher: 'Pengajar',
    parent: 'Orang Tua',
    guest: 'Tamu',
  };

  const renderNavTree = () => (
    <nav className="space-y-1 px-3 py-2" aria-label="Menu utama">
      {navItems.map((item) => {
        const Icon = item.icon;
        if (item.children) {
          const anyChildActive = item.children.some((c) => c.id === currentRoute);
          return (
            <div key={item.label} className="space-y-1">
              <button
                type="button"
                onClick={() => setProgressExpanded((p) => !p)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
                  anyChildActive
                    ? 'bg-[#FFF8EC] text-[#46534A]'
                    : 'text-[#5A675E] hover:bg-[#FAFAF6]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0 text-[#537A5C]" />
                  <span className="truncate">{item.label}</span>
                </span>
                {progressExpanded ? (
                  <ChevronDown className="w-4 h-4 shrink-0 text-[#6C7A70]" />
                ) : (
                  <ChevronRight className="w-4 h-4 shrink-0 text-[#6C7A70]" />
                )}
              </button>
              {progressExpanded && (
                <div className="pl-4 space-y-1">
                  {item.children.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = currentRoute === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectNav(sub.id)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#DCECE2] text-[#2F3B33]'
                            : 'text-[#6C7A70] hover:bg-[#FAFAF6] hover:text-[#46534A]'
                        }`}
                      >
                        <SubIcon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        }

        const isActive =
          currentRoute === item.id ||
          (item.id === 'students' && currentRoute === 'student-profile' && activeRole !== 'parent');

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectNav(item.id)}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-[#DCECE2] text-[#2F3B33]'
                : 'text-[#5A675E] hover:bg-[#FAFAF6] hover:text-[#46534A]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0 text-[#537A5C]" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#FAFAF6] text-[#46534A] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#E7ECE5] z-30">
        <div className="px-5 py-5 border-b border-[#EEF2EC] flex items-center gap-3">
          <SafeImage
            src="/src/assets/images/school_emblem_annahl_1795790414962.jpg"
            alt="Logo TAUD SAQU ANNAHL"
            fallbackText="AN"
            className="w-10 h-10 rounded-2xl object-cover border border-[#E7ECE5] shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#46534A] truncate">TAUD SAQU ANNAHL</p>
            <p className="text-[11px] text-[#6C7A70] truncate">
              Portal {roleLabels[activeRole]}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-3">{renderNavTree()}</div>

        <div className="p-4 border-t border-[#EEF2EC] bg-[#FFF8EC]/60">
          <div className="flex items-center gap-3">
            <SafeImage
              src={appUser?.photoUrl}
              alt={appUser?.displayName || 'Pengguna'}
              fallbackText={appUser?.displayName || 'SA'}
              className="w-9 h-9 rounded-xl object-cover shrink-0 text-xs"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#46534A] truncate">
                {appUser?.displayName}
              </p>
              <p className="text-[11px] text-[#6C7A70] truncate">{appUser?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Keluar"
              className="p-2 rounded-xl text-[#6C7A70] hover:bg-[#F6D6C8]/60 hover:text-[#46534A] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E7ECE5] z-10">
            <div className="px-4 py-4 border-b border-[#EEF2EC] flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <SafeImage
                  src="/src/assets/images/school_emblem_annahl_1795790414962.jpg"
                  alt="Logo"
                  fallbackText="AN"
                  className="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#46534A] truncate">TAUD SAQU ANNAHL</p>
                  <p className="text-[11px] text-[#6C7A70]">{roleLabels[activeRole]}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-xl text-[#6C7A70] hover:bg-[#FAFAF6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-2">{renderNavTree()}</div>

            <div className="p-4 border-t border-[#EEF2EC] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{appUser?.displayName}</p>
                <p className="text-[11px] text-[#6C7A70] truncate">{appUser?.email}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F6D6C8] text-xs font-semibold text-[#46534A] shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-[#FAFAF6]/95 backdrop-blur-sm border-b border-[#E7ECE5] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-xl bg-white border border-[#E7ECE5] text-[#46534A]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#46534A] truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E7ECE5] text-xs font-semibold text-[#537A5C]">
              <span>Portal {roleLabels[activeRole]}</span>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifikasi"
                className="relative p-2.5 rounded-xl bg-white border border-[#E7ECE5] text-[#46534A] hover:bg-[#FFF8EC] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F6D6C8] border border-white text-[10px] font-bold text-[#46534A] flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E7ECE5] rounded-[18px] shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#EEF2EC] bg-[#FFF8EC] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#46534A]">
                      Notifikasi ({unreadCount} baru)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          markAllNotificationsRead(
                            notifications.filter((n) => !n.isRead).map((n) => n.id)
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#537A5C] hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#EFF2ED]">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-xs text-center text-[#6C7A70]">
                        Belum ada notifikasi terbaru.
                      </p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.isRead) void markNotificationRead(n.id);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#FAFAF6] transition-colors ${
                            !n.isRead ? 'bg-[#DCECE2]/30' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#46534A]">{n.title}</span>
                            {!n.isRead && (
                              <span className="text-[10px] font-semibold text-[#537A5C] shrink-0">
                                Baru
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6C7A70] mt-1 leading-relaxed">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 h-14 bg-white border-t border-[#E7ECE5] z-30 grid grid-cols-5"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = currentRoute === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectNav(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                active ? 'text-[#2F3B33] bg-[#DCECE2]/50' : 'text-[#6C7A70]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[60px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
