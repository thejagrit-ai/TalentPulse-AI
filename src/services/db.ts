import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy, 
  onSnapshot,
  limit
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { 
  UserAccount, 
  CandidateProfile, 
  JobListing, 
  JobApplication, 
  ChatMessage, 
  SystemNotification 
} from "../types";

/**
 * Clean undefined properties from objects recursively before saving to Firestore
 */
export function cleanUndefined(obj: any): any {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(cleanUndefined);
  }
  const clean: any = {};
  for (const key of Object.keys(obj)) {
    if (obj[key] !== undefined) {
      clean[key] = cleanUndefined(obj[key]);
    }
  }
  return clean;
}

/**
 * Fetch a user account from FireStore
 */
export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const docRef = doc(db, "users", uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserAccount;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Save user account to FireStore
 */
export async function saveUserAccount(user: UserAccount): Promise<void> {
  const path = `users/${user.id}`;
  try {
    const docRef = doc(db, "users", user.id);
    await setDoc(docRef, cleanUndefined(user));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Fetch all users (Admin only)
 */
export async function getAllUsers(): Promise<UserAccount[]> {
  const path = "users";
  try {
    const colRef = collection(db, "users");
    const snap = await getDocs(colRef);
    return snap.docs.map(d => d.data() as UserAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Update suspended status of a user (Admin only)
 */
export async function updateUserSuspension(userId: string, suspended: boolean): Promise<void> {
  const path = `users/${userId}`;
  try {
    const docRef = doc(db, "users", userId);
    await updateDoc(docRef, { suspended });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Verify Recruiter (Admin only)
 */
export async function verifyRecruiterStatus(userId: string, verified: boolean): Promise<void> {
  const path = `users/${userId}`;
  try {
    const docRef = doc(db, "users", userId);
    await updateDoc(docRef, { verifiedRecruiter: verified });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Delete a user account record (Admin only)
 */
export async function deleteUserAccount(userId: string): Promise<void> {
  const path = `users/${userId}`;
  try {
    const docRef = doc(db, "users", userId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Fetch professional profile
 */
export async function getCandidateProfile(userId: string): Promise<CandidateProfile | null> {
  const path = `profiles/${userId}`;
  try {
    const docRef = doc(db, "profiles", userId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as CandidateProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Save candidate professional profile
 */
export async function saveCandidateProfile(profileId: string, profile: Omit<CandidateProfile, "id">): Promise<void> {
  const path = `profiles/${profileId}`;
  try {
    const docRef = doc(db, "profiles", profileId);
    await setDoc(docRef, cleanUndefined(profile), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Save recruiter professional profile
 */
export async function getRecruiterProfile(userId: string): Promise<any | null> {
  const path = "recruiterProfiles";
  try {
    const docRef = doc(db, "recruiterProfiles", userId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveRecruiterProfile(userId: string, profile: any): Promise<void> {
  const path = `recruiterProfiles/${userId}`;
  try {
    const docRef = doc(db, "recruiterProfiles", userId);
    await setDoc(docRef, cleanUndefined(profile), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Submit job posting (Recruiter or Admin)
 */
export async function postJob(job: Omit<JobListing, "id">): Promise<string> {
  const path = "jobs";
  try {
    const colRef = collection(db, "jobs");
    const docRef = await addDoc(colRef, job);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Update job listing fields
 */
export async function updateJob(jobId: string, updates: Partial<JobListing>): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    const docRef = doc(db, "jobs", jobId);
    await updateDoc(docRef, { ...updates, updatedAt: new Date().toISOString() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Delete a job listing by ID
 */
export async function deleteJob(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    const docRef = doc(db, "jobs", jobId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Get all available jobs (approved/pending/all)
 */
export async function getJobs(status?: "approved" | "pending" | "paused"): Promise<JobListing[]> {
  const path = "jobs";
  try {
    let q;
    if (status) {
      q = query(collection(db, "jobs"), where("status", "==", status), orderBy("createdAt", "desc"));
    } else {
      q = query(collection(db, "jobs"), orderBy("createdAt", "desc"));
    }
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() as any }) as JobListing);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Submit job application
 */
export async function applyJob(appData: Omit<JobApplication, "id">): Promise<string> {
  const path = "applications";
  try {
    const colRef = collection(db, "applications");
    const docRef = await addDoc(colRef, appData);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Fetch application details
 */
export async function getApplication(appId: string): Promise<JobApplication | null> {
  const path = `applications/${appId}`;
  try {
    const docRef = doc(db, "applications", appId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as JobApplication;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Update Application State (Recruiter pipeline/Candidate withdraw)
 */
export async function updateApplicationState(appId: string, updates: Partial<JobApplication>): Promise<void> {
  const path = `applications/${appId}`;
  try {
    const docRef = doc(db, "applications", appId);
    await updateDoc(docRef, { ...updates, updatedAt: new Date().toISOString() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Sync Applications real-time or snapshot
 */
export async function getApplicationsForJob(jobId: string): Promise<JobApplication[]> {
  const path = "applications";
  try {
    const q = query(collection(db, "applications"), where("jobId", "==", jobId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() as any }) as JobApplication);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getAllApplications(): Promise<JobApplication[]> {
  const path = "applications";
  try {
    const snap = await getDocs(collection(db, "applications"));
    return snap.docs.map(d => ({ id: d.id, ...d.data() as any }) as JobApplication);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getApplicationsForCandidate(candidateId: string): Promise<JobApplication[]> {
  const path = "applications";
  try {
    const q = query(collection(db, "applications"), where("candidateId", "==", candidateId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() as any }) as JobApplication);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Real-time active chat message listner
 */
export function listenToChatMessages(chatId: string, onUpdate: (messages: ChatMessage[]) => void, onError: (err: unknown) => void) {
  const path = "messages";
  const q = query(
    collection(db, "messages"),
    where("chatId", "==", chatId),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(
    q,
    sync => {
      const msgs = sync.docs.map(d => ({ id: d.id, ...d.data() as any }) as ChatMessage);
      onUpdate(msgs);
    },
    error => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Send real-time chat message
 */
export async function sendChatMessage(msg: Omit<ChatMessage, "id">): Promise<void> {
  const path = "messages";
  try {
    const colRef = collection(db, "messages");
    await addDoc(colRef, msg);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Add System notification
 */
export async function sendNotification(notif: Omit<SystemNotification, "id">): Promise<void> {
  const path = "notifications";
  try {
    const colRef = collection(db, "notifications");
    await addDoc(colRef, notif);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Listen and update notification drawer
 */
export function listenToNotifications(userId: string, onUpdate: (notifs: SystemNotification[]) => void) {
  const path = "notifications";
  const q = query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(
    q,
    sync => {
      const list = sync.docs.map(d => ({ id: d.id, ...d.data() as any }) as SystemNotification);
      onUpdate(list);
    },
    error => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(notifId: string): Promise<void> {
  const path = `notifications/${notifId}`;
  try {
    const docRef = doc(db, "notifications", notifId);
    await updateDoc(docRef, { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
