import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, setDoc, getDocs, query, where, orderBy, limit, getDoc } from 'firebase/firestore';
import { AssessmentResult, Track, CertificateRecord, Course } from '../types';

/**
 * Saves the result of an Initial Assessment or Final Exam.
 */
export const saveTestResult = async (userId: string, track: Track, type: 'initial' | 'final', result: AssessmentResult) => {
  try {
    const ref = collection(db, 'users', userId, 'assessments');
    await addDoc(ref, {
      type,
      track,
      score: result.score,
      levelAssessed: result.level,
      weakAreas: result.weakAreas,
      date: serverTimestamp() // Uses server time for consistency
    });
  } catch (error) {
    console.error("Error saving test result:", error);
    throw error;
  }
};

/**
 * Fetch latest initial assessments keyed by track.
 */
export const getLatestInitialAssessmentsByTrack = async (userId: string): Promise<Record<string, AssessmentResult>> => {
  try {
    const ref = collection(db, 'users', userId, 'assessments');
    const q = query(ref, where('type', '==', 'initial'), orderBy('date', 'desc'));
    const snap = await getDocs(q);

    const map: Record<string, AssessmentResult> = {};
    snap.forEach(docSnap => {
      const data = docSnap.data();
      const track = data.track as string;
      if (!map[track]) {
        map[track] = {
          score: data.score ?? 0,
          level: data.levelAssessed ?? 'Beginner',
          feedback: data.feedback ?? '',
          weakAreas: data.weakAreas ?? []
        };
      }
    });
    return map;
  } catch (error) {
    console.error('Error fetching assessments:', error);
    return {};
  }
};

/**
 * Fetch all saved courses for the user.
 */
export const getUserCourses = async (userId: string): Promise<any[]> => {
  try {
    const ref = collection(db, 'users', userId, 'courses');
    const snap = await getDocs(ref);
    return snap.docs.map(d => {
      const data = d.data();
      return {
        ...data,
        track: data.track || d.id, // fallback to doc id
      };
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return [];
  }
};

/**
 * Permanently saves a generated certificate.
 * Uses certificate.id as the document ID to prevent duplicates.
 */
export const saveCertificate = async (userId: string, certificate: CertificateRecord) => {
  try {
    const ref = doc(db, 'users', userId, 'certificates', certificate.id);
    await setDoc(ref, {
      ...certificate,
      savedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error saving certificate:", error);
    throw error;
  }
};

/**
 * Retrieves all certificates earned by the user.
 */
export const getCertificates = async (userId: string): Promise<CertificateRecord[]> => {
  try {
    const ref = collection(db, 'users', userId, 'certificates');
    const q = query(ref); 
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as CertificateRecord);
  } catch (error) {
    console.error("Error fetching certificates:", error);
    return [];
  }
};

/**
 * Saves the generated course structure.
 * Useful for resuming progress if the user refreshes the page.
 */
export const saveCourseProgress = async (userId: string, course: Course) => {
  try {
    // We store one active course per track (e.g., 'Python')
    const ref = doc(db, 'users', userId, 'courses', course.track);
    await setDoc(ref, {
      ...course,
      lastUpdated: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error("Error saving course:", error);
  }
};

/**
 * Marks a course as completed and stores final metadata.
 */
export const saveCourseCompletion = async (userId: string, track: Track, finalScore: number) => {
  try {
    const ref = doc(db, 'users', userId, 'courses', track);
    await setDoc(ref, {
      completed: true,
      finalScore,
      completedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error("Error saving course completion:", error);
  }
};
