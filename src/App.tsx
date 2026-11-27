/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { AppDataProvider } from './hooks/useAppData';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { DashboardLayout, NavRoute } from './layouts/DashboardLayout';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AttendancePage } from './pages/AttendancePage';
import { IqraProgressPage } from './pages/IqraProgressPage';
import { LoginPage } from './pages/LoginPage';
import { ParentDashboardPage } from './pages/ParentDashboardPage';
import { ParentReportPage } from './pages/ParentReportPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { QuranProgressPage } from './pages/QuranProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { StudentsPage } from './pages/StudentsPage';
import { TarbiyyahPage } from './pages/TarbiyyahPage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { UsersManagementPage } from './pages/UsersManagementPage';

const VALID_ROUTES: NavRoute[] = [
  'dashboard',
  'students',
  'student-profile',
  'teachers',
  'parents',
  'classes',
  'quran',
  'iqra',
  'tarbiyyah',
  'activities',
  'attendance',
  'payments',
  'reports',
  'settings',
];

function routeFromPath(): NavRoute {
  const segment = window.location.pathname.replace(/^\/+|\/+$/g, '') as NavRoute;
  return VALID_ROUTES.includes(segment) ? segment : 'dashboard';
}

const ROUTE_TITLES: Record<NavRoute, string> = {
  dashboard: 'Dashboard',
  students: 'Data Santri',
  'student-profile': 'Profil Santri',
  teachers: 'Data Pengajar',
  parents: 'Data Orang Tua',
  classes: 'Kelas & Kelompok Belajar',
  quran: 'Hafalan Surat Al-Qur’an',
  iqra: 'Perkembangan Iqra',
  tarbiyyah: 'Penilaian Tarbiyyah',
  activities: 'Aktivitas Sensorik & Motorik',
  attendance: 'Absensi Santri',
  payments: 'Pembayaran SPP',
  reports: 'Laporan Perkembangan Anak',
  settings: 'Pengaturan Lembaga',
};

function MainShell() {
  const { firebaseUser, actualRole, activeRole, portalMismatch, loading } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<NavRoute>(routeFromPath);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  useEffect(() => {
    const onPopState = () => setCurrentRoute(routeFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (
      activeRole !== 'admin' &&
      (currentRoute === 'teachers' ||
        currentRoute === 'parents' ||
        currentRoute === 'classes' ||
        currentRoute === 'settings')
    ) {
      setCurrentRoute('dashboard');
      window.history.replaceState(null, '', '/');
    }
  }, [activeRole, currentRoute]);

  const navigate = (route: NavRoute) => {
    setCurrentRoute(route);
    const targetPath = route === 'dashboard' ? '/' : `/${route}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAF6] flex flex-col items-center justify-center gap-3 p-6">
        <div className="w-12 h-12 rounded-2xl bg-[#DCECE2] animate-pulse" />
        <p className="text-sm font-semibold text-[#6C7A70]">
          Menyiapkan Sistem TAUD SAQU ANNAHL...
        </p>
      </div>
    );
  }

  if (!firebaseUser || actualRole === 'guest' || portalMismatch) {
    return <LoginPage />;
  }

  const openStudentProfile = (id: string) => {
    setSelectedStudentId(id);
    navigate('student-profile');
  };

  const renderPage = () => {
    switch (currentRoute) {
      case 'dashboard':
        if (activeRole === 'admin') {
          return (
            <AdminDashboardPage
              onNavigate={navigate}
              onSelectStudent={setSelectedStudentId}
            />
          );
        }
        if (activeRole === 'teacher') {
          return (
            <TeacherDashboardPage
              onNavigate={navigate}
              onSelectStudent={setSelectedStudentId}
            />
          );
        }
        return (
          <ParentDashboardPage
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onNavigate={navigate}
          />
        );

      case 'students':
        return <StudentsPage onOpenProfile={openStudentProfile} />;

      case 'student-profile':
        return (
          <StudentProfilePage
            studentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onBack={() =>
              navigate(activeRole === 'parent' ? 'dashboard' : 'students')
            }
          />
        );

      case 'teachers':
        return activeRole === 'admin' ? (
          <UsersManagementPage mode="teachers" />
        ) : (
          <AdminGateFallback onBack={() => navigate('dashboard')} />
        );

      case 'parents':
        return activeRole === 'admin' ? (
          <UsersManagementPage mode="parents" />
        ) : (
          <AdminGateFallback onBack={() => navigate('dashboard')} />
        );

      case 'classes':
        return activeRole === 'admin' ? (
          <UsersManagementPage mode="classes" />
        ) : (
          <AdminGateFallback onBack={() => navigate('dashboard')} />
        );

      case 'quran':
        return (
          <QuranProgressPage
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
          />
        );

      case 'iqra':
        return (
          <IqraProgressPage
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
          />
        );

      case 'tarbiyyah':
        return (
          <TarbiyyahPage
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
          />
        );

      case 'activities':
        return (
          <ActivitiesPage
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
          />
        );

      case 'attendance':
        return <AttendancePage selectedStudentId={selectedStudentId} />;

      case 'payments':
        return <PaymentsPage />;

      case 'reports':
        return (
          <ParentReportPage
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
          />
        );

      case 'settings':
        return activeRole === 'admin' ? (
          <SettingsPage />
        ) : (
          <AdminGateFallback onBack={() => navigate('dashboard')} />
        );

      default:
        return null;
    }
  };

  return (
    <DashboardLayout
      currentRoute={currentRoute}
      onNavigate={navigate}
      pageTitle={ROUTE_TITLES[currentRoute]}
    >
      {renderPage()}
    </DashboardLayout>
  );
}

function AdminGateFallback({ onBack }: { onBack: () => void }) {
  return (
    <div className="pastel-card p-8 text-center space-y-3">
      <p className="text-base font-bold text-[#46534A]">Akses Khusus Administrator</p>
      <p className="text-sm text-[#6C7A70]">
        Halaman ini hanya tersedia untuk peran Admin TAUD SAQU ANNAHL.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="px-4 py-2 rounded-xl bg-[#B8CDBB] text-xs font-bold text-[#2F3B33]"
      >
        Kembali ke Dashboard
      </button>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <AppDataProvider>
            <MainShell />
            <ToastContainer />
          </AppDataProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
