import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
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
  NotificationType,
  ParentRecord,
  Payment,
  QuranMemorization,
  SchoolSettings,
  Student,
  TarbiyyahAssessment,
  Teacher,
} from '../types';
import { createSafeId, sanitizeString } from '../utils/formatters';

function removeUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  Object.entries(obj).forEach(([key, val]) => {
    if (val !== undefined) {
      result[key] = val;
    }
  });
  return result;
}

export async function sendAppNotification(params: {
  recipientEmail: string;
  recipientUid?: string;
  studentId: string;
  type: NotificationType;
  title: string;
  message: string;
}): Promise<void> {
  const id = createSafeId('notif');
  const path = `notifications/${id}`;
  try {
    await setDoc(
      doc(db, 'notifications', id),
      removeUndefined({
        id,
        recipientUid: params.recipientUid || '',
        recipientEmail: sanitizeString(params.recipientEmail, 150),
        studentId: sanitizeString(params.studentId, 128),
        type: params.type,
        title: sanitizeString(params.title, 140),
        message: sanitizeString(params.message, 500),
        isRead: false,
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.update(doc(db, 'notifications', id), { isRead: true });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

// --- TEACHERS ---
export async function saveTeacher(
  data: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('tch');
  const path = `teachers/${id}`;
  const payload = removeUndefined({
    id,
    uid: sanitizeString(data.uid, 128),
    fullName: sanitizeString(data.fullName, 120),
    email: sanitizeString(data.email.toLowerCase(), 150),
    phone: sanitizeString(data.phone, 30),
    specialization: sanitizeString(data.specialization, 120),
    classIds: (data.classIds || []).slice(0, 20),
    isActive: Boolean(data.isActive),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'teachers', id), payload);
    } else {
      await setDoc(doc(db, 'teachers', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteTeacher(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'teachers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teachers/${id}`);
  }
}

// --- PARENTS ---
export async function saveParent(
  data: Omit<ParentRecord, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('prt');
  const path = `parents/${id}`;
  const payload = removeUndefined({
    id,
    uid: sanitizeString(data.uid, 128),
    fullName: sanitizeString(data.fullName, 120),
    email: sanitizeString(data.email.toLowerCase(), 150),
    whatsapp: sanitizeString(data.whatsapp, 30),
    address: sanitizeString(data.address, 300),
    studentIds: (data.studentIds || []).slice(0, 15),
    isActive: Boolean(data.isActive),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'parents', id), payload);
    } else {
      await setDoc(doc(db, 'parents', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteParent(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'parents', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `parents/${id}`);
  }
}

// --- CLASSES ---
export async function saveClassroom(
  data: Omit<Classroom, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('cls');
  const path = `classes/${id}`;
  const payload = removeUndefined({
    id,
    name: sanitizeString(data.name, 80),
    level: sanitizeString(data.level, 60),
    schedule: sanitizeString(data.schedule, 120),
    teacherId: sanitizeString(data.teacherId, 128),
    teacherUid: sanitizeString(data.teacherUid, 128),
    teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
    teacherName: sanitizeString(data.teacherName, 120),
    capacity: Math.min(100, Math.max(1, Number(data.capacity || 15))),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'classes', id), payload);
    } else {
      await setDoc(doc(db, 'classes', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteClassroom(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'classes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `classes/${id}`);
  }
}

// --- STUDENTS ---
export async function saveStudent(
  data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('std');
  const path = `students/${id}`;
  const payload = removeUndefined({
    id,
    photoUrl: sanitizeString(data.photoUrl, 120000),
    fullName: sanitizeString(data.fullName, 120),
    nickname: sanitizeString(data.nickname, 60),
    birthPlace: sanitizeString(data.birthPlace, 80),
    birthDate: sanitizeString(data.birthDate, 20),
    gender: data.gender,
    fatherName: sanitizeString(data.fatherName, 120),
    motherName: sanitizeString(data.motherName, 120),
    parentWhatsapp: sanitizeString(data.parentWhatsapp, 30),
    parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
    parentUid: sanitizeString(data.parentUid, 128),
    address: sanitizeString(data.address, 300),
    classId: sanitizeString(data.classId, 128),
    className: sanitizeString(data.className, 80),
    teacherId: sanitizeString(data.teacherId, 128),
    teacherUid: sanitizeString(data.teacherUid, 128),
    teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
    startDate: sanitizeString(data.startDate, 20),
    monthlySpp: Math.max(0, Number(data.monthlySpp || 0)),
    status: data.status,
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'students', id), payload);
    } else {
      await setDoc(doc(db, 'students', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteStudent(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
  }
}

// --- QURAN MEMORIZATION ---
export async function saveQuranMemorization(
  data: Omit<QuranMemorization, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('qur');
  const path = `quranMemorization/${id}`;
  const totalAyah = Math.max(1, Math.min(300, Number(data.totalAyah)));
  const memorizedAyah = Math.max(0, Math.min(totalAyah, Number(data.memorizedAyah)));
  const payload = removeUndefined({
    id,
    studentId: sanitizeString(data.studentId, 128),
    studentName: sanitizeString(data.studentName, 120),
    teacherUid: sanitizeString(data.teacherUid, 128),
    teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
    parentUid: sanitizeString(data.parentUid, 128),
    parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
    surahNumber: Number(data.surahNumber),
    surahName: sanitizeString(data.surahName, 80),
    totalAyah,
    memorizedAyah,
    status: data.status,
    startDate: sanitizeString(data.startDate, 20),
    completedDate: sanitizeString(data.completedDate, 20),
    teacherNote: sanitizeString(data.teacherNote, 1000),
    recordedBy: sanitizeString(data.recordedBy, 120),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'quranMemorization', id), {
        memorizedAyah,
        status: data.status,
        completedDate: sanitizeString(data.completedDate, 20),
        teacherNote: sanitizeString(data.teacherNote, 1000),
        recordedBy: sanitizeString(data.recordedBy, 120),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'quranMemorization', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    if (data.parentEmail) {
      await sendAppNotification({
        recipientEmail: data.parentEmail,
        recipientUid: data.parentUid,
        studentId: data.studentId,
        type: 'perkembangan',
        title: `Update Hafalan Surat ${data.surahName}`,
        message: `${data.studentName} saat ini pada status "${data.status}" (${memorizedAyah}/${totalAyah} ayat).`,
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteQuranMemorization(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'quranMemorization', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `quranMemorization/${id}`);
  }
}

// --- IQRA PROGRESS ---
export async function saveIqraProgress(
  data: Omit<IqraProgress, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('iqr');
  const path = `iqraProgress/${id}`;
  const payload = removeUndefined({
    id,
    studentId: sanitizeString(data.studentId, 128),
    studentName: sanitizeString(data.studentName, 120),
    teacherUid: sanitizeString(data.teacherUid, 128),
    teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
    parentUid: sanitizeString(data.parentUid, 128),
    parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
    volume: Math.min(6, Math.max(1, Number(data.volume))),
    currentPage: Math.min(50, Math.max(1, Number(data.currentPage))),
    lastMasteredPage: Math.min(50, Math.max(0, Number(data.lastMasteredPage))),
    totalVolumePages: Math.min(50, Math.max(1, Number(data.totalVolumePages || 32))),
    material: sanitizeString(data.material, 200),
    learningDate: sanitizeString(data.learningDate, 20),
    status: data.status,
    teacherNote: sanitizeString(data.teacherNote, 1000),
    recordedBy: sanitizeString(data.recordedBy, 120),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'iqraProgress', id), {
        volume: payload.volume,
        currentPage: payload.currentPage,
        lastMasteredPage: payload.lastMasteredPage,
        totalVolumePages: payload.totalVolumePages,
        material: payload.material,
        learningDate: payload.learningDate,
        status: payload.status,
        teacherNote: payload.teacherNote,
        recordedBy: payload.recordedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'iqraProgress', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    if (data.parentEmail) {
      await sendAppNotification({
        recipientEmail: data.parentEmail,
        recipientUid: data.parentUid,
        studentId: data.studentId,
        type: 'perkembangan',
        title: `Perkembangan Iqra Jilid ${data.volume}`,
        message: `${data.studentName} mempelajari halaman ${data.currentPage} (${data.status}).`,
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteIqraProgress(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'iqraProgress', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `iqraProgress/${id}`);
  }
}

// --- TARBIYYAH ASSESSMENT ---
export async function saveTarbiyyahAssessment(
  data: Omit<TarbiyyahAssessment, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('trb');
  const path = `tarbiyyahAssessment/${id}`;
  const cleanIndicators = data.indicators.slice(0, 15).map((item) => ({
    key: sanitizeString(item.key, 50),
    label: sanitizeString(item.label, 120),
    score: Math.min(4, Math.max(1, Number(item.score))) as 1 | 2 | 3 | 4,
    note: sanitizeString(item.note, 300),
  }));
  const avg =
    cleanIndicators.reduce((acc, item) => acc + item.score, 0) /
    Math.max(1, cleanIndicators.length);

  const payload = removeUndefined({
    id,
    studentId: sanitizeString(data.studentId, 128),
    studentName: sanitizeString(data.studentName, 120),
    teacherUid: sanitizeString(data.teacherUid, 128),
    teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
    parentUid: sanitizeString(data.parentUid, 128),
    parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
    assessmentDate: sanitizeString(data.assessmentDate, 20),
    periodLabel: sanitizeString(data.periodLabel, 60),
    indicators: cleanIndicators,
    averageScore: Number(avg.toFixed(2)),
    summaryNote: sanitizeString(data.summaryNote, 1000),
    recordedBy: sanitizeString(data.recordedBy, 120),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'tarbiyyahAssessment', id), {
        assessmentDate: payload.assessmentDate,
        periodLabel: payload.periodLabel,
        indicators: payload.indicators,
        averageScore: payload.averageScore,
        summaryNote: payload.summaryNote,
        recordedBy: payload.recordedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'tarbiyyahAssessment', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    if (data.parentEmail) {
      await sendAppNotification({
        recipientEmail: data.parentEmail,
        recipientUid: data.parentUid,
        studentId: data.studentId,
        type: 'perkembangan',
        title: `Penilaian Tarbiyyah ${data.periodLabel}`,
        message: `Penilaian karakter Islami ${data.studentName} telah diperbarui dengan skor rata-rata ${avg.toFixed(1)}/4.0.`,
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteTarbiyyahAssessment(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tarbiyyahAssessment', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tarbiyyahAssessment/${id}`);
  }
}

// --- ACTIVITIES & PHOTOS ---
export async function saveActivityWithPhotos(
  data: Omit<Activity, 'id' | 'photoIds' | 'createdAt' | 'updatedAt'>,
  photosToSave: { photoUrl: string; caption: string }[],
  existingId?: string,
  existingPhotoIds: string[] = []
): Promise<string> {
  const activityId = existingId || createSafeId('act');
  const path = `activities/${activityId}`;

  try {
    const createdPhotoIds: string[] = [...existingPhotoIds];

    for (const p of photosToSave.slice(0, 10 - existingPhotoIds.length)) {
      const photoId = createSafeId('pho');
      createdPhotoIds.push(photoId);
      const photoPayload: Omit<ActivityPhoto, 'createdAt'> & { createdAt: unknown } = {
        id: photoId,
        activityId,
        studentId: sanitizeString(data.studentId, 128),
        teacherUid: sanitizeString(data.teacherUid, 128),
        teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
        parentUid: sanitizeString(data.parentUid, 128),
        parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
        photoUrl: sanitizeString(p.photoUrl, 120000),
        caption: sanitizeString(p.caption || data.title, 200),
        activityDate: sanitizeString(data.activityDate, 20),
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'activityPhotos', photoId), removeUndefined(photoPayload));
    }

    const activityPayload = removeUndefined({
      id: activityId,
      studentId: sanitizeString(data.studentId, 128),
      studentName: sanitizeString(data.studentName, 120),
      teacherUid: sanitizeString(data.teacherUid, 128),
      teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
      parentUid: sanitizeString(data.parentUid, 128),
      parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
      title: sanitizeString(data.title, 140),
      category: data.category,
      activityDate: sanitizeString(data.activityDate, 20),
      description: sanitizeString(data.description, 1000),
      objective: sanitizeString(data.objective, 600),
      observation: sanitizeString(data.observation, 1000),
      extraNote: sanitizeString(data.extraNote, 600),
      photoIds: createdPhotoIds.slice(0, 10),
      recordedBy: sanitizeString(data.recordedBy, 120),
      updatedAt: serverTimestamp(),
    });

    if (existingId) {
      await updateDoc(doc(db, 'activities', activityId), {
        title: activityPayload.title,
        category: activityPayload.category,
        activityDate: activityPayload.activityDate,
        description: activityPayload.description,
        objective: activityPayload.objective,
        observation: activityPayload.observation,
        extraNote: activityPayload.extraNote,
        photoIds: activityPayload.photoIds,
        recordedBy: activityPayload.recordedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'activities', activityId), {
        ...activityPayload,
        createdAt: serverTimestamp(),
      });
    }

    if (data.parentEmail) {
      await sendAppNotification({
        recipientEmail: data.parentEmail,
        recipientUid: data.parentUid,
        studentId: data.studentId,
        type: 'dokumentasi',
        title: `Dokumentasi Baru: ${data.title}`,
        message: `${data.studentName} mengikuti kegiatan ${data.category} (${createdPhotoIds.length} foto tersimpan).`,
      });
    }
    return activityId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteActivity(activity: Activity): Promise<void> {
  try {
    await deleteDoc(doc(db, 'activities', activity.id));
    for (const pid of activity.photoIds || []) {
      await deleteDoc(doc(db, 'activityPhotos', pid)).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `activities/${activity.id}`);
  }
}

// --- ATTENDANCE ---
export async function saveAttendanceBatch(
  entries: Omit<Attendance, 'id' | 'createdAt' | 'updatedAt'>[],
  existingMap: Record<string, Attendance>
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of entries) {
      const existing = existingMap[item.studentId];
      if (existing) {
        batch.update(doc(db, 'attendance', existing.id), {
          status: item.status,
          reason: sanitizeString(item.reason, 300),
          recordedBy: sanitizeString(item.recordedBy, 120),
          updatedAt: serverTimestamp(),
        });
      } else {
        const id = createSafeId('att');
        batch.set(
          doc(db, 'attendance', id),
          removeUndefined({
            id,
            studentId: sanitizeString(item.studentId, 128),
            studentName: sanitizeString(item.studentName, 120),
            classId: sanitizeString(item.classId, 128),
            className: sanitizeString(item.className, 80),
            teacherUid: sanitizeString(item.teacherUid, 128),
            teacherEmail: sanitizeString(item.teacherEmail.toLowerCase(), 150),
            parentUid: sanitizeString(item.parentUid, 128),
            parentEmail: sanitizeString(item.parentEmail.toLowerCase(), 150),
            date: sanitizeString(item.date, 20),
            status: item.status,
            reason: sanitizeString(item.reason, 300),
            recordedBy: sanitizeString(item.recordedBy, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }
    await batch.commit();

    // Send notifications for non-Hadir statuses or newly recorded attendance
    for (const item of entries.slice(0, 12)) {
      if (item.parentEmail && item.status !== 'Hadir') {
        await sendAppNotification({
          recipientEmail: item.parentEmail,
          recipientUid: item.parentUid,
          studentId: item.studentId,
          type: 'absensi',
          title: `Informasi Absensi (${item.date})`,
          message: `Status kehadiran ${item.studentName} tercatat "${item.status}"${item.reason ? `: ${item.reason}` : '.'}`,
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'attendance');
  }
}

// --- PAYMENTS ---
export async function savePayment(
  data: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('pay');
  const path = `payments/${id}`;
  const payload = removeUndefined({
    id,
    studentId: sanitizeString(data.studentId, 128),
    studentName: sanitizeString(data.studentName, 120),
    className: sanitizeString(data.className, 80),
    parentUid: sanitizeString(data.parentUid, 128),
    parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
    monthLabel: sanitizeString(data.monthLabel, 40),
    monthKey: sanitizeString(data.monthKey, 10),
    amount: Math.max(0, Number(data.amount || 0)),
    dueDate: sanitizeString(data.dueDate, 20),
    status: data.status,
    paymentMethod: sanitizeString(data.paymentMethod, 60),
    paidDate: sanitizeString(data.paidDate, 20),
    proofUrl: sanitizeString(data.proofUrl, 120000),
    note: sanitizeString(data.note, 400),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'payments', id), payload);
    } else {
      await setDoc(doc(db, 'payments', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    if (data.parentEmail) {
      if (!existingId) {
        await sendAppNotification({
          recipientEmail: data.parentEmail,
          recipientUid: data.parentUid,
          studentId: data.studentId,
          type: 'spp',
          title: `Tagihan SPP ${data.monthLabel}`,
          message: `Tagihan SPP ${data.studentName} untuk bulan ${data.monthLabel} telah diterbitkan.`,
        });
      } else if (data.status === 'Lunas') {
        await sendAppNotification({
          recipientEmail: data.parentEmail,
          recipientUid: data.parentUid,
          studentId: data.studentId,
          type: 'konfirmasi',
          title: `Pembayaran SPP ${data.monthLabel} Dikonfirmasi`,
          message: `Terima kasih, pembayaran SPP ${data.studentName} bulan ${data.monthLabel} berstatus Lunas.`,
        });
      }
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function submitParentPaymentProof(params: {
  payment: Payment;
  paymentMethod: string;
  paidDate: string;
  proofUrl: string;
  note: string;
}): Promise<void> {
  const path = `payments/${params.payment.id}`;
  try {
    await updateDoc(doc(db, 'payments', params.payment.id), {
      status: 'Menunggu konfirmasi',
      paymentMethod: sanitizeString(params.paymentMethod, 60),
      paidDate: sanitizeString(params.paidDate, 20),
      proofUrl: sanitizeString(params.proofUrl, 120000),
      note: sanitizeString(params.note, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePayment(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'payments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `payments/${id}`);
  }
}

// --- MONTHLY REPORTS ---
export async function saveMonthlyReport(
  data: Omit<MonthlyReport, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || createSafeId('rpt');
  const path = `monthlyReports/${id}`;
  const payload = removeUndefined({
    id,
    studentId: sanitizeString(data.studentId, 128),
    studentName: sanitizeString(data.studentName, 120),
    teacherUid: sanitizeString(data.teacherUid, 128),
    teacherEmail: sanitizeString(data.teacherEmail.toLowerCase(), 150),
    parentUid: sanitizeString(data.parentUid, 128),
    parentEmail: sanitizeString(data.parentEmail.toLowerCase(), 150),
    periodType: data.periodType,
    periodLabel: sanitizeString(data.periodLabel, 80),
    startDate: sanitizeString(data.startDate, 20),
    endDate: sanitizeString(data.endDate, 20),
    teacherEvaluation: sanitizeString(data.teacherEvaluation, 2000),
    homeRecommendation: sanitizeString(data.homeRecommendation, 1500),
    createdBy: sanitizeString(data.createdBy, 120),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'monthlyReports', id), {
        periodType: payload.periodType,
        periodLabel: payload.periodLabel,
        startDate: payload.startDate,
        endDate: payload.endDate,
        teacherEvaluation: payload.teacherEvaluation,
        homeRecommendation: payload.homeRecommendation,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'monthlyReports', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    if (data.parentEmail) {
      await sendAppNotification({
        recipientEmail: data.parentEmail,
        recipientUid: data.parentUid,
        studentId: data.studentId,
        type: 'perkembangan',
        title: `Laporan Perkembangan Baru (${data.periodLabel})`,
        message: `Laporan perkembangan ${data.studentName} untuk periode ${data.periodLabel} siap dibaca dan diunduh.`,
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMonthlyReport(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'monthlyReports', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `monthlyReports/${id}`);
  }
}

// --- SETTINGS & USERS ---
export async function saveSchoolSettings(data: Omit<SchoolSettings, 'updatedAt'>): Promise<void> {
  const path = `settings/${data.id}`;
  try {
    await setDoc(doc(db, 'settings', data.id), {
      id: sanitizeString(data.id, 128),
      institutionName: sanitizeString(data.institutionName, 120),
      academicYear: sanitizeString(data.academicYear, 40),
      defaultMonthlySpp: Math.max(0, Number(data.defaultMonthlySpp || 0)),
      defaultDueDay: Math.min(28, Math.max(1, Number(data.defaultDueDay || 10))),
      bankAccountInfo: sanitizeString(data.bankAccountInfo, 300),
      adminWhatsapp: sanitizeString(data.adminWhatsapp, 30),
      address: sanitizeString(data.address, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserRole(user: AppUser, role: AppUser['role']): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }
}
