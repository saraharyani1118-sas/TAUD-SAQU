import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import {
  Activity,
  ActivityPhoto,
  AppNotification,
  AppUser,
  Attendance,
  Classroom,
  IqraProgress,
  MonthlyReport,
  ParentRecord,
  Payment,
  QuranMemorization,
  SchoolSettings,
  Student,
  TarbiyyahAssessment,
  Teacher,
} from '../types';
import { useAuth } from './useAuth';

interface AppDataContextValue {
  loadingData: boolean;
  students: Student[];
  teachers: Teacher[];
  parents: ParentRecord[];
  classes: Classroom[];
  quranList: QuranMemorization[];
  iqraList: IqraProgress[];
  tarbiyyahList: TarbiyyahAssessment[];
  activities: Activity[];
  activityPhotos: ActivityPhoto[];
  attendanceList: Attendance[];
  payments: Payment[];
  monthlyReports: MonthlyReport[];
  notifications: AppNotification[];
  users: AppUser[];
  settings: SchoolSettings | null;
  // Scoped datasets based on activeRole (for Admin Preview or real Teacher/Parent)
  scopedStudents: Student[];
  scopedClasses: Classroom[];
  scopedQuran: QuranMemorization[];
  scopedIqra: IqraProgress[];
  scopedTarbiyyah: TarbiyyahAssessment[];
  scopedActivities: Activity[];
  scopedPhotos: ActivityPhoto[];
  scopedAttendance: Attendance[];
  scopedPayments: Payment[];
  scopedReports: MonthlyReport[];
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, actualRole, activeRole, loading: authLoading } = useAuth();
  const [loadingData, setLoadingData] = useState(true);

  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [parents, setParents] = useState<ParentRecord[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [quranList, setQuranList] = useState<QuranMemorization[]>([]);
  const [iqraList, setIqraList] = useState<IqraProgress[]>([]);
  const [tarbiyyahList, setTarbiyyahList] = useState<TarbiyyahAssessment[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityPhotos, setActivityPhotos] = useState<ActivityPhoto[]>([]);
  const [attendanceList, setAttendanceList] = useState<Attendance[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [monthlyReports, setMonthlyReports] = useState<MonthlyReport[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [settings, setSettings] = useState<SchoolSettings | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser || actualRole === 'guest') {
      setStudents([]);
      setTeachers([]);
      setParents([]);
      setClasses([]);
      setQuranList([]);
      setIqraList([]);
      setTarbiyyahList([]);
      setActivities([]);
      setActivityPhotos([]);
      setAttendanceList([]);
      setPayments([]);
      setMonthlyReports([]);
      setNotifications([]);
      setUsers([]);
      setSettings(null);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    const email = (firebaseUser.email || '').toLowerCase();
    const unsubs: Unsubscribe[] = [];

    const subscribeCol = <T,>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      filterField?: string
    ) => {
      const ref = collection(db, colName);
      const q = filterField ? query(ref, where(filterField, '==', email)) : ref;
      const unsub = onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
          setter(items);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, colName);
        }
      );
      unsubs.push(unsub);
    };

    // School settings readable by verified users
    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'school'),
        (snap) => {
          setSettings(snap.exists() ? (snap.data() as SchoolSettings) : null);
          setLoadingData(false);
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, 'settings/school');
        }
      )
    );

    if (actualRole === 'admin') {
      subscribeCol<Student>('students', setStudents);
      subscribeCol<Teacher>('teachers', setTeachers);
      subscribeCol<ParentRecord>('parents', setParents);
      subscribeCol<Classroom>('classes', setClasses);
      subscribeCol<QuranMemorization>('quranMemorization', setQuranList);
      subscribeCol<IqraProgress>('iqraProgress', setIqraList);
      subscribeCol<TarbiyyahAssessment>('tarbiyyahAssessment', setTarbiyyahList);
      subscribeCol<Activity>('activities', setActivities);
      subscribeCol<ActivityPhoto>('activityPhotos', setActivityPhotos);
      subscribeCol<Attendance>('attendance', setAttendanceList);
      subscribeCol<Payment>('payments', setPayments);
      subscribeCol<MonthlyReport>('monthlyReports', setMonthlyReports);
      subscribeCol<AppNotification>('notifications', setNotifications);
      subscribeCol<AppUser>('users', setUsers);
    } else if (actualRole === 'teacher') {
      subscribeCol<Student>('students', setStudents, 'teacherEmail');
      subscribeCol<Teacher>('teachers', setTeachers, 'email');
      subscribeCol<Classroom>('classes', setClasses, 'teacherEmail');
      subscribeCol<QuranMemorization>('quranMemorization', setQuranList, 'teacherEmail');
      subscribeCol<IqraProgress>('iqraProgress', setIqraList, 'teacherEmail');
      subscribeCol<TarbiyyahAssessment>('tarbiyyahAssessment', setTarbiyyahList, 'teacherEmail');
      subscribeCol<Activity>('activities', setActivities, 'teacherEmail');
      subscribeCol<ActivityPhoto>('activityPhotos', setActivityPhotos, 'teacherEmail');
      subscribeCol<Attendance>('attendance', setAttendanceList, 'teacherEmail');
      subscribeCol<MonthlyReport>('monthlyReports', setMonthlyReports, 'teacherEmail');
      subscribeCol<AppNotification>('notifications', setNotifications, 'recipientEmail');
    } else if (actualRole === 'parent') {
      subscribeCol<Student>('students', setStudents, 'parentEmail');
      subscribeCol<ParentRecord>('parents', setParents, 'email');
      subscribeCol<QuranMemorization>('quranMemorization', setQuranList, 'parentEmail');
      subscribeCol<IqraProgress>('iqraProgress', setIqraList, 'parentEmail');
      subscribeCol<TarbiyyahAssessment>('tarbiyyahAssessment', setTarbiyyahList, 'parentEmail');
      subscribeCol<Activity>('activities', setActivities, 'parentEmail');
      subscribeCol<ActivityPhoto>('activityPhotos', setActivityPhotos, 'parentEmail');
      subscribeCol<Attendance>('attendance', setAttendanceList, 'parentEmail');
      subscribeCol<Payment>('payments', setPayments, 'parentEmail');
      subscribeCol<MonthlyReport>('monthlyReports', setMonthlyReports, 'parentEmail');
      subscribeCol<AppNotification>('notifications', setNotifications, 'recipientEmail');
    }

    const timer = setTimeout(() => setLoadingData(false), 700);
    return () => {
      clearTimeout(timer);
      unsubs.forEach((u) => u());
    };
  }, [firebaseUser, actualRole, authLoading]);

  const scopedData = useMemo(() => {
    const email = (firebaseUser?.email || '').toLowerCase();
    if (actualRole !== 'admin' || activeRole === 'admin') {
      return {
        scopedStudents: students,
        scopedClasses: classes,
        scopedQuran: quranList,
        scopedIqra: iqraList,
        scopedTarbiyyah: tarbiyyahList,
        scopedActivities: activities,
        scopedPhotos: activityPhotos,
        scopedAttendance: attendanceList,
        scopedPayments: payments,
        scopedReports: monthlyReports,
      };
    }

    if (activeRole === 'teacher') {
      // In Admin Preview as Teacher: show Ustadzah Aisyah's class or first available teacher
      const previewTeacherEmail =
        teachers.find((t) => students.some((s) => s.teacherEmail === t.email))?.email ||
        teachers[0]?.email ||
        email;
      const teacherStudents = students.filter((s) => s.teacherEmail === previewTeacherEmail);
      const studentIdSet = new Set(teacherStudents.map((s) => s.id));
      return {
        scopedStudents: teacherStudents,
        scopedClasses: classes.filter((c) => c.teacherEmail === previewTeacherEmail),
        scopedQuran: quranList.filter((q) => studentIdSet.has(q.studentId)),
        scopedIqra: iqraList.filter((iq) => studentIdSet.has(iq.studentId)),
        scopedTarbiyyah: tarbiyyahList.filter((t) => studentIdSet.has(t.studentId)),
        scopedActivities: activities.filter((a) => studentIdSet.has(a.studentId)),
        scopedPhotos: activityPhotos.filter((p) => studentIdSet.has(p.studentId)),
        scopedAttendance: attendanceList.filter((a) => studentIdSet.has(a.studentId)),
        scopedPayments: [],
        scopedReports: monthlyReports.filter((r) => studentIdSet.has(r.studentId)),
      };
    }

    // In Admin Preview as Parent: show students linked to admin email or first student
    const myKids = students.filter((s) => s.parentEmail === email);
    const previewKids = myKids.length > 0 ? myKids : students.slice(0, 1);
    const kidIds = new Set(previewKids.map((s) => s.id));
    return {
      scopedStudents: previewKids,
      scopedClasses: classes.filter((c) => previewKids.some((s) => s.classId === c.id)),
      scopedQuran: quranList.filter((q) => kidIds.has(q.studentId)),
      scopedIqra: iqraList.filter((iq) => kidIds.has(iq.studentId)),
      scopedTarbiyyah: tarbiyyahList.filter((t) => kidIds.has(t.studentId)),
      scopedActivities: activities.filter((a) => kidIds.has(a.studentId)),
      scopedPhotos: activityPhotos.filter((p) => kidIds.has(p.studentId)),
      scopedAttendance: attendanceList.filter((a) => kidIds.has(a.studentId)),
      scopedPayments: payments.filter((p) => kidIds.has(p.studentId)),
      scopedReports: monthlyReports.filter((r) => kidIds.has(r.studentId)),
    };
  }, [
    actualRole,
    activeRole,
    firebaseUser,
    students,
    teachers,
    classes,
    quranList,
    iqraList,
    tarbiyyahList,
    activities,
    activityPhotos,
    attendanceList,
    payments,
    monthlyReports,
  ]);

  return (
    <AppDataContext.Provider
      value={{
        loadingData,
        students,
        teachers,
        parents,
        classes,
        quranList,
        iqraList,
        tarbiyyahList,
        activities,
        activityPhotos,
        attendanceList,
        payments,
        monthlyReports,
        notifications,
        users,
        settings,
        ...scopedData,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData harus digunakan di dalam AppDataProvider');
  }
  return ctx;
}
