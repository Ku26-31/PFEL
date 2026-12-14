import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, googleProvider, storage } from '../lib/firebase';
import { apiClient, type BootstrapPayload } from '../services/apiClient';
import { DEMO_USERS, SEED_COURSES } from '../data/seedData';
import type {
  Course,
  CourseStatus,
  Enrollment,
  ForumFlair,
  ForumPost,
  ForumReply,
  KaggleTier,
  KnowledgeLevel,
  Lesson,
  LessonAttachment,
  MediaType,
  PresenceActionType,
  PresenceLog,
  PublicProfile,
  QuizQuestion,
  QuizSubmission,
  RosterEntry,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types/kagglearn';
import { inferAttachmentMediaType, validateUploadFile } from '../utils/logic';

export type GatePhase = 'auth' | 'enroll' | 'ready';

export interface ToastNotice {
  id: number;
  type: 'info' | 'success' | 'error';
  message: string;
}

interface PlatformContextValue {
  gatePhase: GatePhase;
  authReady: boolean;
  loadingData: boolean;
  isAuthenticated: boolean;
  firebaseUser: User | null;
  activeTestAccountUid: string | null;
  currentUser: UserProfile;
  effectiveRole: UserRole;
  previewCourses: Course[];
  courses: Course[];
  lessonsByCourse: Record<string, Lesson[]>;
  courseQuizzes: Record<string, QuizQuestion[]>;
  quizSubmissions: QuizSubmission[];
  authorBadges: Record<string, Record<string, { tier: KaggleTier; scorePercent: number }>>;
  accessibleForumCourseIds: string[];
  hasForumAccess: (courseId: string) => boolean;
  enrollments: Enrollment[];
  roster: RosterEntry[];
  posts: ForumPost[];
  replies: ForumReply[];
  userVotes: Record<string, 1 | -1>;
  presenceLogs: PresenceLog[];
  publicProfiles: PublicProfile[];
  allUsers: UserProfile[];
  toast: ToastNotice | null;
  dismissToast: () => void;
  showToast: (message: string, type?: ToastNotice['type']) => void;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  selectTestAccountForOnboarding: (uid: string, skipToWorkspace?: boolean) => Promise<void>;
  switchToTestAccount: (uid: string) => Promise<void>;
  clearTestAccount: () => Promise<void>;
  completeOnboarding: (payload: {
    displayName?: string;
    headline?: string;
    department?: string;
    role?: UserRole;
    courseIds: string[];
  }) => Promise<void>;
  enterWorkspaceDirectly: () => void;
  openAuthGate: (phase?: 'auth' | 'enroll') => void;
  refreshWorkspace: () => Promise<void>;
  enrollInCourse: (courseId: string) => Promise<void>;
  toggleLessonComplete: (courseId: string, lessonId: string, quizScore?: number) => Promise<void>;
  submitCourseQuiz: (
    courseId: string,
    answers: Record<string, number>,
  ) => Promise<QuizSubmission | null>;
  saveCourse: (payload: {
    id?: string;
    title: string;
    subtitle: string;
    description: string;
    objectives?: string[];
    level: KnowledgeLevel;
    category: string;
    thumbnailUrl?: string;
    estimatedHours: number;
    published?: boolean;
  }) => Promise<string | null>;
  updateCourseGovernance: (
    courseId: string,
    patch: { featured?: boolean; status?: CourseStatus },
  ) => Promise<void>;
  deleteCourse: (courseId: string) => Promise<void>;
  saveLesson: (payload: {
    id?: string;
    courseId: string;
    title: string;
    summary: string;
    order: number;
    durationMinutes: number;
    mediaType: MediaType;
    markdownContent: string;
    videoUrl?: string;
    audioUrl?: string;
    externalUrl?: string;
    codeSnippet?: string;
    codeLanguage?: string;
    attachments: LessonAttachment[];
    quiz: QuizQuestion[];
  }) => Promise<string | null>;
  deleteLesson: (courseId: string, lessonId: string) => Promise<void>;
  uploadLocalFile: (
    courseId: string,
    file: File,
    onProgress?: (pct: number) => void,
  ) => Promise<LessonAttachment>;
  createForumPost: (payload: {
    courseId: string;
    title: string;
    body: string;
    flair: ForumFlair;
  }) => Promise<{ ok: boolean; id?: string; error?: string }>;
  createForumReply: (payload: {
    courseId: string;
    postId: string;
    parentReplyId?: string;
    body: string;
  }) => Promise<{ ok: boolean; id?: string; error?: string }>;
  voteOnItem: (
    courseId: string,
    targetType: 'post' | 'reply',
    targetId: string,
    value: 1 | -1,
  ) => Promise<void>;
  togglePinPost: (postId: string, pinned: boolean) => Promise<void>;
  toggleLockPost: (postId: string, locked: boolean) => Promise<void>;
  toggleFlagPost: (postId: string, flagged: boolean) => Promise<void>;
  deleteForumPost: (postId: string) => Promise<void>;
  toggleVerifyReply: (postId: string, replyId: string, verified: boolean) => Promise<void>;
  logPresence: (courseId: string, actionType: PresenceActionType, minutes: number) => Promise<void>;
  updateOwnProfile: (patch: {
    displayName?: string;
    headline?: string;
    bio?: string;
    department?: string;
  }) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
  updateUserStatus: (uid: string, status: UserStatus) => Promise<void>;
  loadSampleCourses: () => Promise<void>;
}

const DEFAULT_FALLBACK_USER: UserProfile = DEMO_USERS[0];
const PlatformContext = createContext<PlatformContextValue | null>(null);

function isAutostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

function getAutostartUid(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') !== '1') return null;
  return params.get('uid') || 'demo-student-01';
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const autostart = useRef(isAutostartRequested());
  const autoRestoredRealSession = useRef(false);
  const [gatePhase, setGatePhase] = useState<GatePhase>(autostart.current ? 'ready' : 'auth');
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [activeTestAccountUid, setActiveTestAccountUid] = useState<string | null>(
    getAutostartUid(),
  );

  const [previewCourses, setPreviewCourses] = useState<Course[]>(SEED_COURSES);
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEFAULT_FALLBACK_USER);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, Lesson[]>>({});
  const [courseQuizzes, setCourseQuizzes] = useState<Record<string, QuizQuestion[]>>({});
  const [quizSubmissions, setQuizSubmissions] = useState<QuizSubmission[]>([]);
  const [authorBadges, setAuthorBadges] = useState<
    Record<string, Record<string, { tier: KaggleTier; scorePercent: number }>>
  >({});
  const [accessibleForumCourseIds, setAccessibleForumCourseIds] = useState<string[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [userVotes, setUserVotes] = useState<Record<string, 1 | -1>>({});
  const [presenceLogs, setPresenceLogs] = useState<PresenceLog[]>([]);
  const [publicProfiles, setPublicProfiles] = useState<PublicProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: ToastNotice['type'] = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), type, message });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const applyBootstrap = useCallback((data: BootstrapPayload) => {
    setCurrentUser(data.currentUser);
    setCourses(data.courses);
    setPreviewCourses(data.courses);
    setLessonsByCourse(data.lessonsByCourse);
    setCourseQuizzes(data.courseQuizzes || {});
    setQuizSubmissions(data.quizSubmissions || []);
    setAuthorBadges(data.authorBadges || {});
    setAccessibleForumCourseIds(data.accessibleForumCourseIds || []);
    setEnrollments(data.enrollments);
    setRoster(data.roster);
    setPosts(data.posts);
    setReplies(data.replies);
    setUserVotes(data.userVotes);
    setPresenceLogs(data.presenceLogs);
    setPublicProfiles(data.publicProfiles);
    setAllUsers(data.adminUsers);
  }, []);

  const accessibleForumSet = useMemo(
    () => new Set(accessibleForumCourseIds),
    [accessibleForumCourseIds],
  );

  const hasForumAccess = useCallback(
    (courseId: string) => accessibleForumSet.has(courseId),
    [accessibleForumSet],
  );

  // Load public catalog preview on first mount
  useEffect(() => {
    let active = true;
    void apiClient
      .getCatalogPreview()
      .then((res) => {
        if (active && res.courses.length > 0) {
          setPreviewCourses(res.courses);
        }
      })
      .catch(() => {
        // Keep bundled preview fallback while warming up
      });
    return () => {
      active = false;
    };
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const fetchWorkspaceFor = useCallback(
    async (testUid: string | null): Promise<BootstrapPayload | null> => {
      setLoadingData(true);
      try {
        const data = await apiClient.getBootstrap(testUid);
        applyBootstrap(data);
        return data;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load workspace data.';
        showToast(message, 'error');
        return null;
      } finally {
        setLoadingData(false);
      }
    },
    [applyBootstrap, showToast],
  );

  useEffect(() => {
    if (!authReady) return;
    if (autostart.current && activeTestAccountUid) {
      void fetchWorkspaceFor(activeTestAccountUid);
      autostart.current = false;
      return;
    }
    // Automatically restore an active real Firebase Google session across page reloads
    if (firebaseUser && !activeTestAccountUid && !autoRestoredRealSession.current) {
      autoRestoredRealSession.current = true;
      void fetchWorkspaceFor(null).then((data) => {
        if (!data) return;
        setGatePhase(data.currentUser.onboardingCompleted ? 'ready' : 'enroll');
      });
      return;
    }
    if (firebaseUser && !activeTestAccountUid && gatePhase === 'ready' && courses.length === 0) {
      void fetchWorkspaceFor(null);
    }
  }, [authReady, firebaseUser, activeTestAccountUid, gatePhase, courses.length, fetchWorkspaceFor]);

  const refreshWorkspace = useCallback(async () => {
    if (!activeTestAccountUid && !firebaseUser) return;
    await fetchWorkspaceFor(activeTestAccountUid);
  }, [activeTestAccountUid, firebaseUser, fetchWorkspaceFor]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      autoRestoredRealSession.current = true;
      setActiveTestAccountUid(null);
      setFirebaseUser(cred.user);
      const data = await fetchWorkspaceFor(null);
      if (!data) return false;
      if (data.currentUser.onboardingCompleted) {
        setGatePhase('ready');
        showToast(`Signed in as ${data.currentUser.displayName}.`, 'success');
      } else {
        setGatePhase('enroll');
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      showToast(msg.includes('popup-closed') ? 'Sign-in cancelled.' : msg, 'error');
      return false;
    }
  }, [fetchWorkspaceFor, showToast]);

  const signOutUser = useCallback(async () => {
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
    } catch {
      // Ignore sign-out errors
    }
    autoRestoredRealSession.current = false;
    setActiveTestAccountUid(null);
    setGatePhase('auth');
    showToast('Signed out.', 'info');
  }, [firebaseUser, showToast]);

  const selectTestAccountForOnboarding = useCallback(
    async (uid: string, skipToWorkspace = false) => {
      setActiveTestAccountUid(uid);
      const data = await fetchWorkspaceFor(uid);
      if (data) {
        setGatePhase(skipToWorkspace ? 'ready' : 'enroll');
      }
    },
    [fetchWorkspaceFor],
  );

  const switchToTestAccount = useCallback(
    async (uid: string) => {
      setActiveTestAccountUid(uid);
      const data = await fetchWorkspaceFor(uid);
      if (data) {
        setGatePhase('ready');
        showToast(`Switched to ${data.currentUser.displayName} (${data.currentUser.role}).`, 'success');
      }
    },
    [fetchWorkspaceFor, showToast],
  );

  const clearTestAccount = useCallback(async () => {
    setActiveTestAccountUid(null);
    if (firebaseUser) {
      const data = await fetchWorkspaceFor(null);
      if (data) {
        setGatePhase('ready');
        showToast(`Returned to ${data.currentUser.displayName}.`, 'info');
      }
    } else {
      setGatePhase('auth');
    }
  }, [firebaseUser, fetchWorkspaceFor, showToast]);

  const completeOnboarding = useCallback(
    async (payload: {
      displayName?: string;
      headline?: string;
      department?: string;
      role?: UserRole;
      courseIds: string[];
    }) => {
      setLoadingData(true);
      try {
        const data = await apiClient.completeOnboarding(payload, activeTestAccountUid);
        applyBootstrap(data);
        setGatePhase('ready');
        showToast(
          data.currentUser.role === 'student' && payload.courseIds.length > 0
            ? `Workspace ready with ${payload.courseIds.length} enrolled course${payload.courseIds.length === 1 ? '' : 's'}.`
            : 'Workspace ready.',
          'success',
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to save setup.', 'error');
      } finally {
        setLoadingData(false);
      }
    },
    [activeTestAccountUid, applyBootstrap, showToast],
  );

  const enterWorkspaceDirectly = useCallback(() => {
    setGatePhase('ready');
  }, []);

  const openAuthGate = useCallback((phase: 'auth' | 'enroll' = 'auth') => {
    setGatePhase(phase);
  }, []);

  const enrollInCourse = useCallback(
    async (courseId: string) => {
      try {
        await apiClient.enrollInCourse(courseId, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Enrolled in course. Course forum unlocked.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Enrollment failed.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const toggleLessonComplete = useCallback(
    async (courseId: string, lessonId: string, quizScore?: number) => {
      try {
        const res = await apiClient.toggleLessonProgress(
          { courseId, lessonId, quizScore },
          activeTestAccountUid,
        );
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(
          res.completed
            ? `Lesson completed (${res.progressPercent}% course progress).`
            : 'Lesson marked incomplete.',
          'success',
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update progress.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const submitCourseQuiz = useCallback(
    async (courseId: string, answers: Record<string, number>): Promise<QuizSubmission | null> => {
      try {
        const submission = await apiClient.submitCourseQuiz(courseId, answers, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(
          `Quiz graded: ${submission.scorePercent}% — ${submission.tier} badge earned!`,
          'success',
        );
        return submission;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Quiz submission failed.', 'error');
        return null;
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const saveCourse = useCallback(
    async (payload: {
      id?: string;
      title: string;
      subtitle: string;
      description: string;
      objectives?: string[];
      level: KnowledgeLevel;
      category: string;
      thumbnailUrl?: string;
      estimatedHours: number;
      published?: boolean;
    }) => {
      try {
        const res = await apiClient.saveCourse(payload, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(payload.id ? 'Course updated.' : 'Course created.', 'success');
        return res.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save course.', 'error');
        return null;
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const updateCourseGovernance = useCallback(
    async (courseId: string, patch: { featured?: boolean; status?: CourseStatus }) => {
      try {
        await apiClient.updateCourseGovernance(courseId, patch, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Course settings updated.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update course.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const deleteCourse = useCallback(
    async (courseId: string) => {
      try {
        await apiClient.deleteCourse(courseId, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Course removed.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to delete course.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const saveLesson = useCallback(
    async (payload: {
      id?: string;
      courseId: string;
      title: string;
      summary: string;
      order: number;
      durationMinutes: number;
      mediaType: MediaType;
      markdownContent: string;
      videoUrl?: string;
      audioUrl?: string;
      externalUrl?: string;
      codeSnippet?: string;
      codeLanguage?: string;
      attachments: LessonAttachment[];
      quiz: QuizQuestion[];
    }) => {
      try {
        const res = await apiClient.saveLesson(payload, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(payload.id ? 'Lesson updated.' : 'Lesson added.', 'success');
        return res.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save lesson.', 'error');
        return null;
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const deleteLesson = useCallback(
    async (courseId: string, lessonId: string) => {
      try {
        await apiClient.deleteLesson(courseId, lessonId, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Lesson deleted.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to delete lesson.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const uploadLocalFile = useCallback(
    async (
      courseId: string,
      file: File,
      onProgress?: (pct: number) => void,
    ): Promise<LessonAttachment> => {
      const validation = validateUploadFile(file);
      if (!validation.valid) {
        throw new Error(validation.error || 'Invalid file.');
      }
      const mediaType = inferAttachmentMediaType(file.type, file.name);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

      if (firebaseUser && !activeTestAccountUid) {
        try {
          const storageRef = ref(storage, `courses/${courseId}/uploads/${Date.now()}_${safeName}`);
          const task = uploadBytesResumable(storageRef, file, {
            contentType: file.type || 'application/octet-stream',
          });
          const url = await new Promise<string>((resolve, reject) => {
            task.on(
              'state_changed',
              (snap) => {
                if (onProgress && snap.totalBytes > 0) {
                  onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
                }
              },
              reject,
              async () => {
                resolve(await getDownloadURL(task.snapshot.ref));
              },
            );
          });
          return {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            sizeBytes: file.size,
            storageUrl: url,
            mediaType,
            uploadedAt: Date.now(),
          };
        } catch {
          // Fall through to object URL preview if Storage rules or bucket are unconfigured
        }
      }

      if (onProgress) onProgress(100);
      return {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        storageUrl: URL.createObjectURL(file),
        mediaType,
        uploadedAt: Date.now(),
      };
    },
    [firebaseUser, activeTestAccountUid],
  );

  const createForumPost = useCallback(
    async (payload: {
      courseId: string;
      title: string;
      body: string;
      flair: ForumFlair;
    }): Promise<{ ok: boolean; id?: string; error?: string }> => {
      try {
        const res = await apiClient.createPost(payload, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Discussion posted and saved.', 'success');
        return { ok: true, id: res.id };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create post.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const createForumReply = useCallback(
    async (payload: {
      courseId: string;
      postId: string;
      parentReplyId?: string;
      body: string;
    }): Promise<{ ok: boolean; id?: string; error?: string }> => {
      try {
        const res = await apiClient.createReply(payload, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Reply posted and saved.', 'success');
        return { ok: true, id: res.id };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to post reply.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const voteOnItem = useCallback(
    async (courseId: string, targetType: 'post' | 'reply', targetId: string, value: 1 | -1) => {
      try {
        await apiClient.vote({ courseId, targetType, targetId, value }, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save vote.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const togglePinPost = useCallback(
    async (postId: string, pinned: boolean) => {
      try {
        await apiClient.togglePin(postId, pinned, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(pinned ? 'Thread pinned.' : 'Thread unpinned.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update pin state.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const toggleLockPost = useCallback(
    async (postId: string, locked: boolean) => {
      try {
        await apiClient.toggleLockPost(postId, locked, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(locked ? 'Thread locked.' : 'Thread unlocked.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update lock state.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const toggleFlagPost = useCallback(
    async (postId: string, flagged: boolean) => {
      try {
        await apiClient.toggleFlagPost(postId, flagged, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(flagged ? 'Thread flagged for review.' : 'Flag cleared.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update flag state.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const deleteForumPost = useCallback(
    async (postId: string) => {
      try {
        await apiClient.deletePost(postId, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Thread deleted.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to delete thread.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const toggleVerifyReply = useCallback(
    async (postId: string, replyId: string, verified: boolean) => {
      try {
        await apiClient.toggleVerifyReply(postId, replyId, verified, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(verified ? 'Marked as verified answer.' : 'Removed verification.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to verify reply.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const logPresence = useCallback(
    async (courseId: string, actionType: PresenceActionType, minutes: number) => {
      try {
        await apiClient.logPresence({ courseId, actionType, minutes }, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        if (actionType === 'study_session') {
          showToast(`Logged +${minutes} min study block.`, 'success');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to log study activity.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const updateOwnProfile = useCallback(
    async (patch: { displayName?: string; headline?: string; bio?: string; department?: string }) => {
      try {
        await apiClient.updateProfile(patch, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast('Profile saved.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const updateUserRole = useCallback(
    async (uid: string, role: UserRole) => {
      try {
        await apiClient.updateUserRole(uid, role, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(`Updated role to ${role}.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update role.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const updateUserStatus = useCallback(
    async (uid: string, status: UserStatus) => {
      try {
        await apiClient.updateUserStatus(uid, status, activeTestAccountUid);
        await fetchWorkspaceFor(activeTestAccountUid);
        showToast(status === 'suspended' ? 'User suspended.' : 'User reactivated.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
      }
    },
    [activeTestAccountUid, fetchWorkspaceFor, showToast],
  );

  const loadSampleCourses = useCallback(async () => {
    try {
      await apiClient.seedSampleData(activeTestAccountUid);
      await fetchWorkspaceFor(activeTestAccountUid);
      showToast('Demo courses & seed data synced.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to sync demo data.', 'error');
    }
  }, [activeTestAccountUid, fetchWorkspaceFor, showToast]);

  const value = useMemo<PlatformContextValue>(
    () => ({
      gatePhase,
      authReady,
      loadingData,
      isAuthenticated: Boolean(firebaseUser),
      firebaseUser,
      activeTestAccountUid,
      currentUser,
      effectiveRole: currentUser.role,
      previewCourses,
      courses,
      lessonsByCourse,
      courseQuizzes,
      quizSubmissions,
      authorBadges,
      accessibleForumCourseIds,
      hasForumAccess,
      enrollments,
      roster,
      posts,
      replies,
      userVotes,
      presenceLogs,
      publicProfiles,
      allUsers,
      toast,
      dismissToast,
      showToast,
      signInWithGoogle,
      signOutUser,
      selectTestAccountForOnboarding,
      switchToTestAccount,
      clearTestAccount,
      completeOnboarding,
      enterWorkspaceDirectly,
      openAuthGate,
      refreshWorkspace,
      enrollInCourse,
      toggleLessonComplete,
      submitCourseQuiz,
      saveCourse,
      updateCourseGovernance,
      deleteCourse,
      saveLesson,
      deleteLesson,
      uploadLocalFile,
      createForumPost,
      createForumReply,
      voteOnItem,
      togglePinPost,
      toggleLockPost,
      toggleFlagPost,
      deleteForumPost,
      toggleVerifyReply,
      logPresence,
      updateOwnProfile,
      updateUserRole,
      updateUserStatus,
      loadSampleCourses,
    }),
    [
      gatePhase,
      authReady,
      loadingData,
      firebaseUser,
      activeTestAccountUid,
      currentUser,
      previewCourses,
      courses,
      lessonsByCourse,
      courseQuizzes,
      quizSubmissions,
      authorBadges,
      accessibleForumCourseIds,
      hasForumAccess,
      enrollments,
      roster,
      posts,
      replies,
      userVotes,
      presenceLogs,
      publicProfiles,
      allUsers,
      toast,
      dismissToast,
      showToast,
      signInWithGoogle,
      signOutUser,
      selectTestAccountForOnboarding,
      switchToTestAccount,
      clearTestAccount,
      completeOnboarding,
      enterWorkspaceDirectly,
      openAuthGate,
      refreshWorkspace,
      enrollInCourse,
      toggleLessonComplete,
      submitCourseQuiz,
      saveCourse,
      updateCourseGovernance,
      deleteCourse,
      saveLesson,
      deleteLesson,
      uploadLocalFile,
      createForumPost,
      createForumReply,
      voteOnItem,
      togglePinPost,
      toggleLockPost,
      toggleFlagPost,
      deleteForumPost,
      toggleVerifyReply,
      logPresence,
      updateOwnProfile,
      updateUserRole,
      updateUserStatus,
      loadSampleCourses,
    ],
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used inside PlatformProvider');
  return ctx;
}
