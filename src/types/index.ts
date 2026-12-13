export type UserRole = 'admin' | 'teacher' | 'parent' | 'guest';

export type StudentStatus = 'aktif' | 'nonaktif';
export type Gender = 'Laki-laki' | 'Perempuan';

export type QuranStatus =
  | 'Belum dipelajari'
  | 'Sedang menghafal'
  | 'Sudah hafal'
  | 'Perlu murojaah'
  | 'Lancar';

export type IqraStatus =
  | 'Belum dipelajari'
  | 'Sedang belajar'
  | 'Mulai lancar'
  | 'Lancar'
  | 'Perlu pengulangan';

export type TarbiyyahScore = 1 | 2 | 3 | 4;

export type ActivityCategory =
  | 'Motorik kasar'
  | 'Motorik halus'
  | 'Sensorik'
  | 'Kreativitas dan seni'
  | 'Aktivitas sosial'
  | 'Aktivitas kemandirian';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';

export type PaymentStatus =
  | 'Lunas'
  | 'Belum dibayar'
  | 'Menunggu konfirmasi'
  | 'Terlambat';

export type ReportPeriodType = 'Mingguan' | 'Bulanan' | 'Rentang Tanggal';

export type NotificationType =
  | 'perkembangan'
  | 'dokumentasi'
  | 'absensi'
  | 'spp'
  | 'konfirmasi';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoUrl?: string;
  phone?: string;
  linkedProfileId?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  uid?: string;
  fullName: string;
  email: string;
  phone: string;
  specialization?: string;
  classIds?: string[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ParentRecord {
  id: string;
  uid?: string;
  fullName: string;
  email: string;
  whatsapp: string;
  address?: string;
  studentIds?: string[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Classroom {
  id: string;
  name: string;
  level: string;
  schedule: string;
  teacherId: string;
  teacherUid?: string;
  teacherEmail: string;
  teacherName: string;
  capacity?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  photoUrl?: string;
  fullName: string;
  nickname: string;
  birthPlace: string;
  birthDate: string;
  gender: Gender;
  fatherName: string;
  motherName: string;
  parentWhatsapp: string;
  parentEmail: string;
  parentUid?: string;
  address: string;
  classId: string;
  className: string;
  teacherId?: string;
  teacherUid?: string;
  teacherEmail: string;
  startDate: string;
  monthlySpp: number;
  status: StudentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuranMemorization {
  id: string;
  studentId: string;
  studentName: string;
  teacherUid?: string;
  teacherEmail: string;
  parentUid?: string;
  parentEmail: string;
  surahNumber: number;
  surahName: string;
  totalAyah: number;
  memorizedAyah: number;
  status: QuranStatus;
  startDate: string;
  completedDate?: string;
  teacherNote: string;
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IqraProgress {
  id: string;
  studentId: string;
  studentName: string;
  teacherUid?: string;
  teacherEmail: string;
  parentUid?: string;
  parentEmail: string;
  volume: number;
  currentPage: number;
  lastMasteredPage: number;
  totalVolumePages: number;
  material: string;
  learningDate: string;
  status: IqraStatus;
  teacherNote: string;
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TarbiyyahIndicatorItem {
  key: string;
  label: string;
  score: TarbiyyahScore;
  note: string;
}

export interface TarbiyyahAssessment {
  id: string;
  studentId: string;
  studentName: string;
  teacherUid?: string;
  teacherEmail: string;
  parentUid?: string;
  parentEmail: string;
  assessmentDate: string;
  periodLabel: string;
  indicators: TarbiyyahIndicatorItem[];
  averageScore: number;
  summaryNote: string;
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Activity {
  id: string;
  studentId: string;
  studentName: string;
  teacherUid?: string;
  teacherEmail: string;
  parentUid?: string;
  parentEmail: string;
  title: string;
  category: ActivityCategory;
  activityDate: string;
  description: string;
  objective: string;
  observation: string;
  extraNote?: string;
  photoIds: string[];
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityPhoto {
  id: string;
  activityId: string;
  studentId: string;
  teacherUid?: string;
  teacherEmail: string;
  parentUid?: string;
  parentEmail: string;
  photoUrl: string;
  caption: string;
  activityDate: string;
  createdAt?: unknown;
}

export interface Attendance {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  teacherUid?: string;
  teacherEmail: string;
  parentUid?: string;
  parentEmail: string;
  date: string;
  status: AttendanceStatus;
  reason?: string;
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Payment {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  parentUid?: string;
  parentEmail: string;
  monthLabel: string;
  monthKey: string;
  amount: number;
  dueDate: string;
  status: PaymentStatus;
  paymentMethod?: string;
  paidDate?: string;
  proofUrl?: string;
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MonthlyReport {
  id: string;
  studentId: string;
  studentName: string;
  teacherUid?: string;
  teacherEmail: string;
  parentUid?: string;
  parentEmail: string;
  periodType: ReportPeriodType;
  periodLabel: string;
  startDate: string;
  endDate: string;
  teacherEvaluation: string;
  homeRecommendation: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  recipientUid?: string;
  recipientEmail: string;
  studentId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface SchoolSettings {
  id: string;
  institutionName: string;
  academicYear: string;
  defaultMonthlySpp: number;
  defaultDueDay: number;
  bankAccountInfo: string;
  adminWhatsapp: string;
  address: string;
  updatedAt?: unknown;
}

export interface SurahReference {
  number: number;
  name: string;
  totalAyah: number;
}

export const JUZ_AMMA_SURAHS: SurahReference[] = [
  { number: 1, name: 'Al-Fatihah', totalAyah: 7 },
  { number: 78, name: 'An-Naba', totalAyah: 40 },
  { number: 79, name: "An-Nazi'at", totalAyah: 46 },
  { number: 80, name: 'Abasa', totalAyah: 42 },
  { number: 81, name: 'At-Takwir', totalAyah: 29 },
  { number: 82, name: 'Al-Infitar', totalAyah: 19 },
  { number: 83, name: 'Al-Mutaffifin', totalAyah: 36 },
  { number: 84, name: 'Al-Insyiqaq', totalAyah: 25 },
  { number: 85, name: 'Al-Buruj', totalAyah: 22 },
  { number: 86, name: 'At-Tariq', totalAyah: 17 },
  { number: 87, name: "Al-A'la", totalAyah: 19 },
  { number: 88, name: 'Al-Ghasyiyah', totalAyah: 26 },
  { number: 89, name: 'Al-Fajr', totalAyah: 30 },
  { number: 90, name: 'Al-Balad', totalAyah: 20 },
  { number: 91, name: 'Asy-Syams', totalAyah: 15 },
  { number: 92, name: 'Al-Lail', totalAyah: 21 },
  { number: 93, name: 'Ad-Duha', totalAyah: 11 },
  { number: 94, name: 'Al-Insyirah', totalAyah: 8 },
  { number: 95, name: 'At-Tin', totalAyah: 8 },
  { number: 96, name: "Al-'Alaq", totalAyah: 19 },
  { number: 97, name: 'Al-Qadr', totalAyah: 5 },
  { number: 98, name: 'Al-Bayyinah', totalAyah: 8 },
  { number: 99, name: 'Az-Zalzalah', totalAyah: 8 },
  { number: 100, name: "Al-'Adiyat", totalAyah: 11 },
  { number: 101, name: "Al-Qari'ah", totalAyah: 11 },
  { number: 102, name: 'At-Takasur', totalAyah: 8 },
  { number: 103, name: "Al-'Asr", totalAyah: 3 },
  { number: 104, name: 'Al-Humazah', totalAyah: 9 },
  { number: 105, name: 'Al-Fil', totalAyah: 5 },
  { number: 106, name: 'Quraisy', totalAyah: 4 },
  { number: 107, name: "Al-Ma'un", totalAyah: 7 },
  { number: 108, name: 'Al-Kausar', totalAyah: 3 },
  { number: 109, name: 'Al-Kafirun', totalAyah: 6 },
  { number: 110, name: 'An-Nasr', totalAyah: 3 },
  { number: 111, name: 'Al-Lahab', totalAyah: 5 },
  { number: 112, name: 'Al-Ikhlas', totalAyah: 4 },
  { number: 113, name: 'Al-Falaq', totalAyah: 5 },
  { number: 114, name: 'An-Nas', totalAyah: 6 },
];

export const QURAN_STATUS_OPTIONS: QuranStatus[] = [
  'Belum dipelajari',
  'Sedang menghafal',
  'Sudah hafal',
  'Perlu murojaah',
  'Lancar',
];

export const IQRA_STATUS_OPTIONS: IqraStatus[] = [
  'Belum dipelajari',
  'Sedang belajar',
  'Mulai lancar',
  'Lancar',
  'Perlu pengulangan',
];

export const TARBIYYAH_INDICATORS: { key: string; label: string }[] = [
  { key: 'adab_guru', label: 'Adab kepada guru' },
  { key: 'adab_teman', label: 'Adab kepada teman' },
  { key: 'adab_makan', label: 'Adab makan dan minum' },
  { key: 'adab_ruangan', label: 'Adab masuk dan keluar ruangan' },
  { key: 'salam', label: 'Mengucapkan salam' },
  { key: 'doa_harian', label: 'Membiasakan doa harian' },
  { key: 'kedisiplinan', label: 'Kedisiplinan' },
  { key: 'kemandirian', label: 'Kemandirian' },
  { key: 'kebersihan', label: 'Menjaga kebersihan' },
  { key: 'sikap_harian', label: 'Sikap dan perilaku sehari-hari' },
];

export const TARBIYYAH_SCALE_LABELS: Record<TarbiyyahScore, string> = {
  1: 'Belum berkembang',
  2: 'Mulai berkembang',
  3: 'Berkembang sesuai harapan',
  4: 'Berkembang sangat baik',
};

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Motorik kasar',
  'Motorik halus',
  'Sensorik',
  'Kreativitas dan seni',
  'Aktivitas sosial',
  'Aktivitas kemandirian',
];

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'Hadir',
  'Izin',
  'Sakit',
  'Alpa',
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'Lunas',
  'Belum dibayar',
  'Menunggu konfirmasi',
  'Terlambat',
];

export const BOOTSTRAPPED_ADMIN_EMAIL = 'saraharyani1118@gmail.com';

export const MULTI_ROLE_ADMIN_EMAILS: readonly string[] = [
  BOOTSTRAPPED_ADMIN_EMAIL,
  'viviarianinovi25@gmail.com',
  'anastasyaap97@gmail.com',
];
