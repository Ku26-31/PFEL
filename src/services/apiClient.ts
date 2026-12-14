import { auth } from '../lib/firebase';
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

export interface BootstrapPayload {
  currentUser: UserProfile;
  courses: Course[];
  lessonsByCourse: Record<string, Lesson[]>;
  courseQuizzes: Record<string, QuizQuestion[]>;
  quizSubmissions: QuizSubmission[];
  authorBadges: Record<string, Record<string, { tier: KaggleTier; scorePercent: number }>>;
  accessibleForumCourseIds: string[];
  enrollments: Enrollment[];
  roster: RosterEntry[];
  posts: ForumPost[];
  replies: ForumReply[];
  userVotes: Record<string, 1 | -1>;
  presenceLogs: PresenceLog[];
  publicProfiles: PublicProfile[];
  adminUsers: UserProfile[];
}

async function buildHeaders(testAccountUid: string | null, forceRefresh = false): Promise<Headers> {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (testAccountUid) {
    headers.set('X-Test-Account', testAccountUid);
    return headers;
  }

  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required.');
  }
  const token = await user.getIdToken(forceRefresh);
  headers.set('Authorization', `Bearer ${token}`);
  return headers;
}

async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; testAccountUid?: string | null; public?: boolean } = {},
  retriedAuth = false,
): Promise<T> {
  const headers = options.public
    ? new Headers({ 'Content-Type': 'application/json' })
    : await buildHeaders(options.testAccountUid ?? null, retriedAuth);

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    cache: 'no-store',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 401 && !options.public && !options.testAccountUid && !retriedAuth && auth.currentUser) {
    return apiRequest<T>(path, options, true);
  }

  if (!res.ok) {
    let errorMessage = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) errorMessage = data.error;
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new Error(errorMessage);
  }

  return (await res.json()) as T;
}

export const apiClient = {
  getCatalogPreview: () => apiRequest<{ courses: Course[] }>('/api/catalog-preview', { public: true }),

  getBootstrap: (testAccountUid: string | null) =>
    apiRequest<BootstrapPayload>('/api/bootstrap', { testAccountUid }),

  completeOnboarding: (
    payload: {
      displayName?: string;
      headline?: string;
      department?: string;
      role?: UserRole;
      courseIds: string[];
    },
    testAccountUid: string | null,
  ) =>
    apiRequest<BootstrapPayload>('/api/onboarding', {
      method: 'POST',
      body: payload,
      testAccountUid,
    }),

  updateProfile: (
    patch: { displayName?: string; headline?: string; bio?: string; department?: string },
    testAccountUid: string | null,
  ) => apiRequest<{ ok: boolean }>('/api/profile', { method: 'PATCH', body: patch, testAccountUid }),

  updateUserRole: (uid: string, role: UserRole, testAccountUid: string | null) =>
    apiRequest<{ uid: string; role: UserRole }>(`/api/users/${encodeURIComponent(uid)}/role`, {
      method: 'PATCH',
      body: { role },
      testAccountUid,
    }),

  updateUserStatus: (uid: string, status: UserStatus, testAccountUid: string | null) =>
    apiRequest<{ uid: string; status: UserStatus }>(`/api/users/${encodeURIComponent(uid)}/status`, {
      method: 'PATCH',
      body: { status },
      testAccountUid,
    }),

  enrollInCourse: (courseId: string, testAccountUid: string | null) =>
    apiRequest<{ id: string }>('/api/enrollments', {
      method: 'POST',
      body: { courseId },
      testAccountUid,
    }),

  toggleLessonProgress: (
    payload: { courseId: string; lessonId: string; completed?: boolean; quizScore?: number },
    testAccountUid: string | null,
  ) =>
    apiRequest<{
      completed: boolean;
      completedLessonIds: string[];
      progressPercent: number;
      status: 'active' | 'completed';
    }>('/api/lesson-progress', {
      method: 'POST',
      body: payload,
      testAccountUid,
    }),

  submitCourseQuiz: (
    courseId: string,
    answers: Record<string, number>,
    testAccountUid: string | null,
  ) =>
    apiRequest<QuizSubmission>(`/api/courses/${encodeURIComponent(courseId)}/quiz-submit`, {
      method: 'POST',
      body: { answers },
      testAccountUid,
    }),

  saveCourse: (
    payload: {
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
    },
    testAccountUid: string | null,
  ) => apiRequest<{ id: string }>('/api/courses', { method: 'POST', body: payload, testAccountUid }),

  updateCourseGovernance: (
    courseId: string,
    patch: { featured?: boolean; status?: CourseStatus },
    testAccountUid: string | null,
  ) =>
    apiRequest<{ ok: boolean }>(`/api/courses/${encodeURIComponent(courseId)}/governance`, {
      method: 'PATCH',
      body: patch,
      testAccountUid,
    }),

  deleteCourse: (courseId: string, testAccountUid: string | null) =>
    apiRequest<{ ok: boolean }>(`/api/courses/${encodeURIComponent(courseId)}`, {
      method: 'DELETE',
      testAccountUid,
    }),

  saveLesson: (
    payload: {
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
    },
    testAccountUid: string | null,
  ) => apiRequest<{ id: string }>('/api/lessons', { method: 'POST', body: payload, testAccountUid }),

  deleteLesson: (courseId: string, lessonId: string, testAccountUid: string | null) =>
    apiRequest<{ ok: boolean }>(
      `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
      { method: 'DELETE', testAccountUid },
    ),

  createPost: (
    payload: { courseId: string; title: string; body: string; flair: ForumFlair },
    testAccountUid: string | null,
  ) => apiRequest<{ id: string }>('/api/forum/posts', { method: 'POST', body: payload, testAccountUid }),

  createReply: (
    payload: { courseId: string; postId: string; parentReplyId?: string; body: string },
    testAccountUid: string | null,
  ) => apiRequest<{ id: string }>('/api/forum/replies', { method: 'POST', body: payload, testAccountUid }),

  vote: (
    payload: { courseId: string; targetType: 'post' | 'reply'; targetId: string; value: 1 | -1 },
    testAccountUid: string | null,
  ) =>
    apiRequest<{ nextVote: 1 | -1 | 0; scoreDelta: number }>('/api/forum/vote', {
      method: 'POST',
      body: payload,
      testAccountUid,
    }),

  togglePin: (postId: string, pinned: boolean, testAccountUid: string | null) =>
    apiRequest<{ postId: string; pinned: boolean }>(
      `/api/forum/posts/${encodeURIComponent(postId)}/pin`,
      { method: 'PATCH', body: { pinned }, testAccountUid },
    ),

  toggleLockPost: (postId: string, locked: boolean, testAccountUid: string | null) =>
    apiRequest<{ postId: string; locked: boolean }>(
      `/api/forum/posts/${encodeURIComponent(postId)}/lock`,
      { method: 'PATCH', body: { locked }, testAccountUid },
    ),

  toggleFlagPost: (postId: string, flagged: boolean, testAccountUid: string | null) =>
    apiRequest<{ postId: string; flagged: boolean }>(
      `/api/forum/posts/${encodeURIComponent(postId)}/flag`,
      { method: 'PATCH', body: { flagged }, testAccountUid },
    ),

  deletePost: (postId: string, testAccountUid: string | null) =>
    apiRequest<{ ok: boolean }>(`/api/forum/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      testAccountUid,
    }),

  toggleVerifyReply: (
    postId: string,
    replyId: string,
    verified: boolean,
    testAccountUid: string | null,
  ) =>
    apiRequest<{ postId: string; replyId: string; verified: boolean }>(
      `/api/forum/replies/${encodeURIComponent(replyId)}/verify`,
      { method: 'PATCH', body: { postId, verified }, testAccountUid },
    ),

  logPresence: (
    payload: { courseId: string; actionType: PresenceActionType; minutes: number },
    testAccountUid: string | null,
  ) => apiRequest<{ ok: boolean }>('/api/presence', { method: 'POST', body: payload, testAccountUid }),

  seedSampleData: (testAccountUid: string | null) =>
    apiRequest<{ seeded: boolean; count: number }>('/api/seed', { method: 'POST', testAccountUid }),
};
