import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  castForumVote,
  checkCourseForumAccess,
  completeUserOnboarding,
  createForumPostRecord,
  createForumReplyRecord,
  deleteCourseRecord,
  deleteForumPostRecord,
  deleteLessonRecord,
  enrollUserInCourse,
  ensureSeeded,
  getBootstrapPayload,
  getCourseById,
  getForumPostById,
  getOrCreateFirebaseUser,
  getPublicCatalogPreview,
  getUserByUid,
  recordPresenceEvent,
  submitOneAttemptCourseQuiz,
  togglePostFlag,
  togglePostLock,
  togglePostPin,
  toggleReplyVerified,
  toggleUserLessonCompletion,
  updateCourseGovernanceRecord,
  updateUserProfileRecord,
  updateUserRoleRecord,
  updateUserStatusRecord,
  upsertCourseRecord,
  upsertLessonRecord,
} from './src/db/repository.ts';
import { ALLOWED_TEST_ACCOUNT_UIDS, requireActor, type ActorIdentity, type AuthRequest } from './src/middleware/auth.ts';
import type {
  CourseStatus,
  ForumFlair,
  KnowledgeLevel,
  MediaType,
  PresenceActionType,
  UserRole,
  UserStatus,
} from './src/types/kagglearn.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;

const VALID_ROLES = new Set<UserRole>(['student', 'teacher', 'admin']);
const VALID_LEVELS = new Set<KnowledgeLevel>(['Beginner', 'Intermediate', 'Advanced', 'All Levels']);
const VALID_FLAIRS = new Set<ForumFlair>([
  'Question',
  'Resource',
  'Discussion',
  'TP / Assignment',
  'Announcement',
]);
const VALID_MEDIA = new Set<MediaType>(['markdown', 'video', 'audio', 'document', 'link', 'quiz']);
const VALID_ACTIONS = new Set<PresenceActionType>([
  'lesson_view',
  'lesson_complete',
  'forum_post',
  'forum_reply',
  'study_session',
]);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '2mb' }));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // Ensures real Firebase users always have a synced PostgreSQL user row before any mutation
  const resolveActorUser = async (actor: ActorIdentity) => {
    const existing = await getUserByUid(actor.uid);
    if (existing) return existing;
    if (!actor.isTestAccount) {
      return getOrCreateFirebaseUser({
        uid: actor.uid,
        email: actor.email,
        displayName: actor.name,
        photoURL: actor.picture,
      });
    }
    return null;
  };

  // Public preview of catalog courses for the initial Auth & Enrollment onboarding screen
  app.get('/api/catalog-preview', async (_req, res) => {
    try {
      const courses = await getPublicCatalogPreview();
      res.json({ courses });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load catalog preview.';
      res.status(500).json({ error: message });
    }
  });

  // Role-scoped bootstrap payload for signed-in Google user or selected ready test account
  app.get('/api/bootstrap', requireActor, async (req: AuthRequest, res) => {
    try {
      const payload = await getBootstrapPayload(req.actor!);
      res.json(payload);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load workspace data.';
      res.status(500).json({ error: message });
    }
  });

  // Complete Auth & Enrollment onboarding phase
  app.post('/api/onboarding', requireActor, async (req: AuthRequest, res) => {
    try {
      const { displayName, headline, department, role, courseIds } = req.body ?? {};
      const safeCourseIds = Array.isArray(courseIds)
        ? courseIds.filter((c): c is string => typeof c === 'string' && c.length > 0 && c.length <= 120)
        : [];
      const requestedRole = VALID_ROLES.has(role) ? (role as UserRole) : undefined;

      await resolveActorUser(req.actor!);
      await completeUserOnboarding({
        uid: req.actor!.uid,
        displayName: typeof displayName === 'string' ? displayName.slice(0, 80) : undefined,
        headline: typeof headline === 'string' ? headline.slice(0, 120) : undefined,
        department: typeof department === 'string' ? department.slice(0, 80) : undefined,
        role: requestedRole,
        courseIds: safeCourseIds,
        allowRoleSelection: !req.actor!.isTestAccount,
      });

      const payload = await getBootstrapPayload(req.actor!);
      res.json(payload);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to complete onboarding.';
      res.status(500).json({ error: message });
    }
  });

  // Update own profile
  app.patch('/api/profile', requireActor, async (req: AuthRequest, res) => {
    try {
      await resolveActorUser(req.actor!);
      const { displayName, headline, bio, department } = req.body ?? {};
      await updateUserProfileRecord(req.actor!.uid, {
        displayName: typeof displayName === 'string' ? displayName.slice(0, 80) : undefined,
        headline: typeof headline === 'string' ? headline.slice(0, 120) : undefined,
        bio: typeof bio === 'string' ? bio.slice(0, 500) : undefined,
        department: typeof department === 'string' ? department.slice(0, 80) : undefined,
      });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update profile.';
      res.status(500).json({ error: message });
    }
  });

  // Admin-only: update user role (RBAC)
  app.patch('/api/users/:uid/role', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await getUserByUid(req.actor!.uid);
      if (!actorUser || actorUser.role !== 'admin') {
        res.status(403).json({ error: 'Only administrators can modify user roles.' });
        return;
      }

      const targetUid = String(req.params.uid || '').trim();
      const { role } = req.body ?? {};
      if (!targetUid || !VALID_ROLES.has(role)) {
        res.status(400).json({ error: 'Invalid target user or role.' });
        return;
      }

      // Guard: test admin account can only mutate seeded accounts, not real Firebase users
      const isSeededTarget =
        ALLOWED_TEST_ACCOUNT_UIDS.has(targetUid) ||
        targetUid.startsWith('demo-') ||
        targetUid.startsWith('faculty-');
      if (req.actor!.isTestAccount && !isSeededTarget) {
        res.status(403).json({ error: 'Sign in with your Google admin account to modify real users.' });
        return;
      }

      const updated = await updateUserRoleRecord(targetUid, role as UserRole);
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update user role.';
      res.status(500).json({ error: message });
    }
  });

  // Admin-only: suspend or reactivate a user
  app.patch('/api/users/:uid/status', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await getUserByUid(req.actor!.uid);
      if (!actorUser || actorUser.role !== 'admin') {
        res.status(403).json({ error: 'Only administrators can change account status.' });
        return;
      }
      const targetUid = String(req.params.uid || '').trim();
      const status = req.body?.status as UserStatus;
      if (!targetUid || (status !== 'active' && status !== 'suspended')) {
        res.status(400).json({ error: 'Invalid user or status.' });
        return;
      }
      if (targetUid === actorUser.uid) {
        res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
        return;
      }
      const isSeededTarget =
        ALLOWED_TEST_ACCOUNT_UIDS.has(targetUid) ||
        targetUid.startsWith('demo-') ||
        targetUid.startsWith('faculty-');
      if (req.actor!.isTestAccount && !isSeededTarget) {
        res.status(403).json({ error: 'Sign in with your Google admin account to modify real users.' });
        return;
      }
      const updated = await updateUserStatusRecord(targetUid, status);
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update account status.';
      res.status(500).json({ error: message });
    }
  });

  // STRICT STUDENT-ONLY: Enroll in a course
  app.post('/api/enrollments', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended') {
        res.status(403).json({ error: 'Account unavailable or suspended.' });
        return;
      }
      if (actorUser.role !== 'student') {
        res.status(403).json({ error: 'Only student accounts can enroll in courses.' });
        return;
      }
      const { courseId } = req.body ?? {};
      if (typeof courseId !== 'string' || !courseId.trim()) {
        res.status(400).json({ error: 'Course ID is required.' });
        return;
      }
      const result = await enrollUserInCourse(actorUser.uid, courseId.trim());
      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to enroll in course.';
      res.status(500).json({ error: message });
    }
  });

  // STRICT STUDENT-ONLY: Toggle lesson completion
  app.post('/api/lesson-progress', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended') {
        res.status(403).json({ error: 'Account unavailable or suspended.' });
        return;
      }
      if (actorUser.role !== 'student') {
        res.status(403).json({ error: 'Only student accounts can mark lessons complete.' });
        return;
      }
      const { courseId, lessonId, completed, quizScore } = req.body ?? {};
      if (typeof courseId !== 'string' || typeof lessonId !== 'string' || !courseId || !lessonId) {
        res.status(400).json({ error: 'courseId and lessonId are required.' });
        return;
      }
      const result = await toggleUserLessonCompletion({
        userUid: actorUser.uid,
        courseId: courseId.trim(),
        lessonId: lessonId.trim(),
        completed: typeof completed === 'boolean' ? completed : undefined,
        quizScore: typeof quizScore === 'number' ? Math.max(0, Math.min(100, Math.round(quizScore))) : undefined,
      });
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update lesson progress.';
      res.status(500).json({ error: message });
    }
  });

  // STRICT STUDENT-ONLY, ONE-ATTEMPT IMMUTABLE: Submit graded course quiz
  app.post('/api/courses/:courseId/quiz-submit', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended') {
        res.status(403).json({ error: 'Account unavailable or suspended.' });
        return;
      }
      if (actorUser.role !== 'student') {
        res.status(403).json({ error: 'Only student accounts can take quizzes and earn tier badges.' });
        return;
      }
      const courseId = String(req.params.courseId || '').trim();
      const answers = req.body?.answers;
      if (!courseId || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
        res.status(400).json({ error: 'Valid courseId and answers map are required.' });
        return;
      }

      const result = await submitOneAttemptCourseQuiz({
        userUid: actorUser.uid,
        courseId,
        answers: answers as Record<string, number>,
      });
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.status(201).json(result.submission);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to submit quiz.';
      res.status(500).json({ error: message });
    }
  });

  // Teacher/Admin: create or update course (Teachers can only edit their own courses)
  app.post('/api/courses', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended' || (actorUser.role !== 'teacher' && actorUser.role !== 'admin')) {
        res.status(403).json({ error: 'Instructor or Admin role required to manage courses.' });
        return;
      }

      const {
        id,
        title,
        subtitle,
        description,
        objectives,
        level,
        category,
        thumbnailUrl,
        estimatedHours,
        published,
      } = req.body ?? {};
      if (typeof title !== 'string' || title.trim().length < 3) {
        res.status(400).json({ error: 'Course title must be at least 3 characters.' });
        return;
      }

      if (typeof id === 'string' && id.trim()) {
        const existingCourse = await getCourseById(id.trim());
        if (existingCourse && actorUser.role !== 'admin' && existingCourse.instructorUid !== actorUser.uid) {
          res.status(403).json({ error: 'You can only edit courses you created.' });
          return;
        }
      }

      const safeThumb =
        typeof thumbnailUrl === 'string' &&
        (thumbnailUrl.trim() === '' ||
          thumbnailUrl.trim().startsWith('/') ||
          thumbnailUrl.trim().startsWith('https://'))
          ? thumbnailUrl.trim().slice(0, 500)
          : undefined;

      const result = await upsertCourseRecord({
        actorUid: actorUser.uid,
        actorName: actorUser.displayName,
        id: typeof id === 'string' && id.trim() ? id.trim() : undefined,
        title: title.slice(0, 140),
        subtitle: typeof subtitle === 'string' ? subtitle.slice(0, 220) : '',
        description: typeof description === 'string' ? description.slice(0, 2000) : '',
        objectives: Array.isArray(objectives)
          ? objectives.filter((o): o is string => typeof o === 'string' && o.trim().length > 0).slice(0, 8)
          : undefined,
        level: VALID_LEVELS.has(level) ? (level as KnowledgeLevel) : 'Beginner',
        category: typeof category === 'string' && category.trim() ? category.slice(0, 60) : 'Data Science',
        thumbnailUrl: safeThumb,
        estimatedHours: typeof estimatedHours === 'number' ? estimatedHours : 4,
        published: typeof published === 'boolean' ? published : true,
      });
      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save course.';
      res.status(500).json({ error: message });
    }
  });

  // Admin-only: feature / archive / publish course governance
  app.patch('/api/courses/:courseId/governance', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await getUserByUid(req.actor!.uid);
      if (!actorUser || actorUser.role !== 'admin') {
        res.status(403).json({ error: 'Only administrators can change course governance settings.' });
        return;
      }
      const courseId = String(req.params.courseId || '').trim();
      const { featured, status } = req.body ?? {};
      const validStatuses = new Set<CourseStatus>(['published', 'draft', 'archived']);
      const result = await updateCourseGovernanceRecord(courseId, {
        featured: typeof featured === 'boolean' ? featured : undefined,
        status: validStatuses.has(status) ? (status as CourseStatus) : undefined,
      });
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update course governance.';
      res.status(500).json({ error: message });
    }
  });

  // Admin-only: remove course
  app.delete('/api/courses/:courseId', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await getUserByUid(req.actor!.uid);
      if (!actorUser || actorUser.role !== 'admin') {
        res.status(403).json({ error: 'Only administrators can remove courses.' });
        return;
      }
      const courseId = String(req.params.courseId || '').trim();
      const result = await deleteCourseRecord(courseId);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete course.';
      res.status(500).json({ error: message });
    }
  });

  // Teacher (course owner) / Admin: create or update lesson
  app.post('/api/lessons', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended' || (actorUser.role !== 'teacher' && actorUser.role !== 'admin')) {
        res.status(403).json({ error: 'Instructor or Admin role required to manage lessons.' });
        return;
      }

      const body = req.body ?? {};
      if (typeof body.courseId !== 'string' || typeof body.title !== 'string' || body.title.trim().length < 3) {
        res.status(400).json({ error: 'Course ID and lesson title (min 3 chars) are required.' });
        return;
      }

      const course = await getCourseById(body.courseId.trim());
      if (!course) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      if (actorUser.role !== 'admin' && course.instructorUid !== actorUser.uid) {
        res.status(403).json({ error: 'Only the course creator can manage lessons in this course.' });
        return;
      }

      const result = await upsertLessonRecord({
        actorUid: actorUser.uid,
        id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : undefined,
        courseId: body.courseId.trim(),
        title: body.title.slice(0, 140),
        summary: typeof body.summary === 'string' ? body.summary.slice(0, 300) : '',
        order: typeof body.order === 'number' ? body.order : 1,
        durationMinutes: typeof body.durationMinutes === 'number' ? body.durationMinutes : 20,
        mediaType: VALID_MEDIA.has(body.mediaType) ? (body.mediaType as MediaType) : 'markdown',
        markdownContent: typeof body.markdownContent === 'string' ? body.markdownContent.slice(0, 20000) : '',
        videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl.slice(0, 500) : '',
        audioUrl: typeof body.audioUrl === 'string' ? body.audioUrl.slice(0, 500) : '',
        externalUrl: typeof body.externalUrl === 'string' ? body.externalUrl.slice(0, 500) : '',
        codeSnippet: typeof body.codeSnippet === 'string' ? body.codeSnippet.slice(0, 10000) : '',
        codeLanguage: typeof body.codeLanguage === 'string' ? body.codeLanguage.slice(0, 32) : 'python',
        attachments: Array.isArray(body.attachments) ? body.attachments.slice(0, 20) : [],
        quiz: Array.isArray(body.quiz) ? body.quiz.slice(0, 10) : [],
      });
      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save lesson.';
      res.status(500).json({ error: message });
    }
  });

  // Teacher (course owner) / Admin: delete lesson
  app.delete('/api/courses/:courseId/lessons/:lessonId', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended' || (actorUser.role !== 'teacher' && actorUser.role !== 'admin')) {
        res.status(403).json({ error: 'Instructor or Admin role required.' });
        return;
      }
      const courseId = String(req.params.courseId || '').trim();
      const lessonId = String(req.params.lessonId || '').trim();
      const course = await getCourseById(courseId);
      if (!course) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      if (actorUser.role !== 'admin' && course.instructorUid !== actorUser.uid) {
        res.status(403).json({ error: 'Only the course creator can delete lessons from this course.' });
        return;
      }
      const result = await deleteLessonRecord(courseId, lessonId);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete lesson.';
      res.status(500).json({ error: message });
    }
  });

  // Forum: create post (STRICTLY GATED: enrolled student, course creator teacher, or admin)
  app.post('/api/forum/posts', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended') {
        res.status(403).json({ error: 'Account unavailable or suspended.' });
        return;
      }
      const { courseId, title, body, flair } = req.body ?? {};
      if (typeof courseId !== 'string' || typeof title !== 'string' || typeof body !== 'string') {
        res.status(400).json({ error: 'courseId, title, and body are required.' });
        return;
      }
      const hasAccess = await checkCourseForumAccess(actorUser, courseId.trim());
      if (!hasAccess) {
        res.status(403).json({
          error:
            actorUser.role === 'teacher'
              ? 'Only the instructor who created this course can post in its dedicated forum.'
              : 'You must be enrolled in this course to access its dedicated forum.',
        });
        return;
      }
      if (title.trim().length < 3 || body.trim().length < 4) {
        res.status(400).json({ error: 'Post title (min 3 chars) and details (min 4 chars) are required.' });
        return;
      }

      const result = await createForumPostRecord({
        courseId: courseId.trim(),
        authorUid: actorUser.uid,
        authorName: actorUser.displayName,
        authorRole: actorUser.role,
        title: title.slice(0, 180),
        body: body.slice(0, 8000),
        flair: VALID_FLAIRS.has(flair) ? (flair as ForumFlair) : 'Question',
      });
      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create post.';
      res.status(500).json({ error: message });
    }
  });

  // Forum: create reply (STRICTLY GATED + respects locked threads)
  app.post('/api/forum/replies', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended') {
        res.status(403).json({ error: 'Account unavailable or suspended.' });
        return;
      }
      const { courseId, postId, parentReplyId, body } = req.body ?? {};
      if (typeof courseId !== 'string' || typeof postId !== 'string' || typeof body !== 'string' || body.trim().length < 2) {
        res.status(400).json({ error: 'courseId, postId, and reply text are required.' });
        return;
      }
      const hasAccess = await checkCourseForumAccess(actorUser, courseId.trim());
      if (!hasAccess) {
        res.status(403).json({ error: 'You do not have access to this course forum.' });
        return;
      }
      const post = await getForumPostById(postId.trim());
      if (!post) {
        res.status(404).json({ error: 'Discussion thread not found.' });
        return;
      }
      if (post.isLocked && actorUser.role === 'student') {
        res.status(403).json({ error: 'This discussion thread is locked by the instructor.' });
        return;
      }
      const result = await createForumReplyRecord({
        courseId: courseId.trim(),
        postId: postId.trim(),
        parentReplyId: typeof parentReplyId === 'string' && parentReplyId.trim() ? parentReplyId.trim() : undefined,
        authorUid: actorUser.uid,
        authorName: actorUser.displayName,
        authorRole: actorUser.role,
        body: body.slice(0, 6000),
      });
      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to post reply.';
      res.status(500).json({ error: message });
    }
  });

  // Forum: upvote/downvote (STRICTLY GATED)
  app.post('/api/forum/vote', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      if (!actorUser || actorUser.status === 'suspended') {
        res.status(403).json({ error: 'Account unavailable or suspended.' });
        return;
      }
      const { courseId, targetType, targetId, value } = req.body ?? {};
      if (
        typeof courseId !== 'string' ||
        (targetType !== 'post' && targetType !== 'reply') ||
        typeof targetId !== 'string' ||
        (value !== 1 && value !== -1)
      ) {
        res.status(400).json({ error: 'Invalid vote payload.' });
        return;
      }
      const hasAccess = await checkCourseForumAccess(actorUser, courseId.trim());
      if (!hasAccess) {
        res.status(403).json({ error: 'You do not have access to vote in this course forum.' });
        return;
      }
      const result = await castForumVote({
        userUid: actorUser.uid,
        courseId: courseId.trim(),
        targetType,
        targetId: targetId.trim(),
        value,
      });
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save vote.';
      res.status(500).json({ error: message });
    }
  });

  // Course creator Teacher / Admin: pin or unpin post
  app.patch('/api/forum/posts/:postId/pin', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      const post = await getForumPostById(String(req.params.postId));
      if (!actorUser || !post) {
        res.status(404).json({ error: 'Thread not found.' });
        return;
      }
      const course = await getCourseById(post.courseId);
      const canMod = actorUser.role === 'admin' || (actorUser.role === 'teacher' && course?.instructorUid === actorUser.uid);
      if (!canMod) {
        res.status(403).json({ error: 'Only the course instructor or an admin can pin threads.' });
        return;
      }
      const result = await togglePostPin(post.id, Boolean(req.body?.pinned));
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update pin state.';
      res.status(500).json({ error: message });
    }
  });

  // Course creator Teacher / Admin: lock or unlock thread
  app.patch('/api/forum/posts/:postId/lock', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      const post = await getForumPostById(String(req.params.postId));
      if (!actorUser || !post) {
        res.status(404).json({ error: 'Thread not found.' });
        return;
      }
      const course = await getCourseById(post.courseId);
      const canMod = actorUser.role === 'admin' || (actorUser.role === 'teacher' && course?.instructorUid === actorUser.uid);
      if (!canMod) {
        res.status(403).json({ error: 'Only the course instructor or an admin can lock threads.' });
        return;
      }
      const result = await togglePostLock(post.id, Boolean(req.body?.locked));
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to lock thread.';
      res.status(500).json({ error: message });
    }
  });

  // Flag / unflag thread for moderation
  app.patch('/api/forum/posts/:postId/flag', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      const post = await getForumPostById(String(req.params.postId));
      if (!actorUser || !post) {
        res.status(404).json({ error: 'Thread not found.' });
        return;
      }
      const hasAccess = await checkCourseForumAccess(actorUser, post.courseId);
      if (!hasAccess) {
        res.status(403).json({ error: 'No access to this course forum.' });
        return;
      }
      const result = await togglePostFlag(post.id, Boolean(req.body?.flagged));
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update flag.';
      res.status(500).json({ error: message });
    }
  });

  // Course creator Teacher / Admin / Author: delete off-topic thread
  app.delete('/api/forum/posts/:postId', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      const post = await getForumPostById(String(req.params.postId));
      if (!actorUser || !post) {
        res.status(404).json({ error: 'Thread not found.' });
        return;
      }
      const course = await getCourseById(post.courseId);
      const canDelete =
        actorUser.role === 'admin' ||
        (actorUser.role === 'teacher' && course?.instructorUid === actorUser.uid) ||
        post.authorUid === actorUser.uid;
      if (!canDelete) {
        res.status(403).json({ error: 'You do not have permission to delete this thread.' });
        return;
      }
      const result = await deleteForumPostRecord(post.id);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete thread.';
      res.status(500).json({ error: message });
    }
  });

  // Course creator Teacher / Admin: mark reply as verified answer
  app.patch('/api/forum/replies/:replyId/verify', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await resolveActorUser(req.actor!);
      const { postId, verified } = req.body ?? {};
      if (typeof postId !== 'string' || !postId) {
        res.status(400).json({ error: 'postId is required.' });
        return;
      }
      const post = await getForumPostById(postId);
      if (!actorUser || !post) {
        res.status(404).json({ error: 'Thread not found.' });
        return;
      }
      const course = await getCourseById(post.courseId);
      const canMod = actorUser.role === 'admin' || (actorUser.role === 'teacher' && course?.instructorUid === actorUser.uid);
      if (!canMod) {
        res.status(403).json({ error: 'Only the course instructor or an admin can verify answers.' });
        return;
      }
      const result = await toggleReplyVerified(postId, String(req.params.replyId), Boolean(verified));
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to verify reply.';
      res.status(500).json({ error: message });
    }
  });

  // Presence: log active study block
  app.post('/api/presence', requireActor, async (req: AuthRequest, res) => {
    try {
      await resolveActorUser(req.actor!);
      const { courseId, actionType, minutes } = req.body ?? {};
      if (typeof courseId !== 'string' || !courseId.trim()) {
        res.status(400).json({ error: 'courseId is required.' });
        return;
      }
      const result = await recordPresenceEvent({
        userUid: req.actor!.uid,
        courseId: courseId.trim(),
        actionType: VALID_ACTIONS.has(actionType) ? (actionType as PresenceActionType) : 'study_session',
        minutes: typeof minutes === 'number' ? minutes : 15,
      });
      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to log presence event.';
      res.status(500).json({ error: message });
    }
  });

  // Teacher/Admin: idempotent seed trigger
  app.post('/api/seed', requireActor, async (req: AuthRequest, res) => {
    try {
      const actorUser = await getUserByUid(req.actor!.uid);
      if (!actorUser || (actorUser.role !== 'teacher' && actorUser.role !== 'admin')) {
        res.status(403).json({ error: 'Instructor or Admin role required to seed sample courses.' });
        return;
      }
      const result = await ensureSeeded(true);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to seed sample courses.';
      res.status(500).json({ error: message });
    }
  });

  // Mount Vite middleware in development or static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AH Academy server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
