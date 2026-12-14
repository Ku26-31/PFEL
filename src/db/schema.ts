import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface LessonAttachmentJson {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageUrl: string;
  mediaType: 'pdf' | 'slides' | 'video' | 'audio' | 'image' | 'code' | 'document';
  uploadedAt: string;
  uploadedBy: string;
}

export interface LessonQuizJson {
  id?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

// 1. Users table (linked to Firebase Auth UID)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  photoUrl: text('photo_url').notNull().default(''),
  role: text('role').notNull().default('student'), // 'student' | 'teacher' | 'admin'
  status: text('status').notNull().default('active'), // 'active' | 'suspended'
  headline: text('headline').notNull().default(''),
  bio: text('bio').notNull().default(''),
  department: text('department').notNull().default('PFEL'),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Courses table (FK -> users.uid)
export const courses = pgTable('courses', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  description: text('description').notNull(),
  objectives: jsonb('objectives').$type<string[]>().notNull().default([]),
  level: text('level').notNull().default('Beginner'), // 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels'
  category: text('category').notNull().default('Data Science'),
  thumbnailUrl: text('thumbnail_url').notNull().default(''),
  estimatedHours: integer('estimated_hours').notNull().default(4),
  instructorUid: text('instructor_uid').references(() => users.uid, { onDelete: 'set null' }),
  instructorName: text('instructor_name').notNull(),
  status: text('status').notNull().default('published'), // 'published' | 'draft' | 'archived'
  featured: boolean('featured').notNull().default(false),
  isSeeded: boolean('is_seeded').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. Lessons table (FK -> courses.id, users.uid)
export const lessons = pgTable('lessons', {
  id: text('id').primaryKey(),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  orderIndex: integer('order_index').notNull().default(1),
  durationMinutes: integer('duration_minutes').notNull().default(20),
  contentMarkdown: text('content_markdown').notNull(),
  mediaType: text('media_type').notNull().default('markdown'),
  mediaUrl: text('media_url').notNull().default(''),
  codeSnippet: text('code_snippet').notNull().default(''),
  codeLanguage: text('code_language').notNull().default('python'),
  quiz: jsonb('quiz').$type<LessonQuizJson | LessonQuizJson[] | null>().default(null),
  attachments: jsonb('attachments').$type<LessonAttachmentJson[]>().notNull().default([]),
  createdByUid: text('created_by_uid').references(() => users.uid, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Enrollments table (M:N join between student users and courses)
export const enrollments = pgTable(
  'enrollments',
  {
    id: text('id').primaryKey(),
    userUid: text('user_uid')
      .notNull()
      .references(() => users.uid, { onDelete: 'cascade' }),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('enrolled'), // 'enrolled' | 'in_progress' | 'completed'
    progressPercent: integer('progress_percent').notNull().default(0),
    lastLessonId: text('last_lesson_id'),
    enrolledAt: timestamp('enrolled_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('enrollments_user_course_idx').on(table.userUid, table.courseId)],
);

// 5. Lesson Progress table (normalized per-student per-lesson completion)
export const lessonProgress = pgTable(
  'lesson_progress',
  {
    id: text('id').primaryKey(),
    userUid: text('user_uid')
      .notNull()
      .references(() => users.uid, { onDelete: 'cascade' }),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    lessonId: text('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    completed: boolean('completed').notNull().default(false),
    quizScore: integer('quiz_score'),
    completedAt: timestamp('completed_at'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('lesson_progress_user_lesson_idx').on(table.userUid, table.lessonId)],
);

// 6. Quiz Submissions table (Strict Single-Attempt Immutable Grading & Kaggle Tier Badges)
export const quizSubmissions = pgTable(
  'quiz_submissions',
  {
    id: text('id').primaryKey(), // `${courseId}_${userUid}`
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userUid: text('user_uid')
      .notNull()
      .references(() => users.uid, { onDelete: 'cascade' }),
    answers: jsonb('answers').$type<Record<string, number>>().notNull().default({}),
    correctCount: integer('correct_count').notNull().default(0),
    totalQuestions: integer('total_questions').notNull().default(0),
    scorePercent: integer('score_percent').notNull().default(0),
    tier: text('tier').notNull().default('Novice'), // 'Grandmaster' | 'Master' | 'Expert' | 'Contributor' | 'Novice'
    submittedAt: timestamp('submitted_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('quiz_submissions_course_user_idx').on(table.courseId, table.userUid)],
);

// 7. Forum Posts table (FK -> courses.id, users.uid)
export const forumPosts = pgTable('forum_posts', {
  id: text('id').primaryKey(),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id, { onDelete: 'cascade' }),
  courseSlug: text('course_slug').notNull(),
  authorUid: text('author_uid')
    .notNull()
    .references(() => users.uid, { onDelete: 'cascade' }),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull().default('student'),
  title: text('title').notNull(),
  body: text('body').notNull(),
  flair: text('flair').notNull().default('Question'),
  isPinned: boolean('is_pinned').notNull().default(false),
  isLocked: boolean('is_locked').notNull().default(false),
  isFlagged: boolean('is_flagged').notNull().default(false),
  hasVerifiedAnswer: boolean('has_verified_answer').notNull().default(false),
  voteScore: integer('vote_score').notNull().default(0),
  replyCount: integer('reply_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 8. Forum Replies table (FK -> forum_posts.id, courses.id, users.uid)
export const forumReplies = pgTable('forum_replies', {
  id: text('id').primaryKey(),
  postId: text('post_id')
    .notNull()
    .references(() => forumPosts.id, { onDelete: 'cascade' }),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id, { onDelete: 'cascade' }),
  parentReplyId: text('parent_reply_id'),
  authorUid: text('author_uid')
    .notNull()
    .references(() => users.uid, { onDelete: 'cascade' }),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull().default('student'),
  body: text('body').notNull(),
  isVerifiedAnswer: boolean('is_verified_answer').notNull().default(false),
  voteScore: integer('vote_score').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 9. Forum Votes table (composite unique per user + target)
export const forumVotes = pgTable(
  'forum_votes',
  {
    id: text('id').primaryKey(),
    targetType: text('target_type').notNull(), // 'post' | 'reply'
    targetId: text('target_id').notNull(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userUid: text('user_uid')
      .notNull()
      .references(() => users.uid, { onDelete: 'cascade' }),
    value: integer('value').notNull(), // 1 | -1
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('forum_votes_target_user_idx').on(table.targetType, table.targetId, table.userUid),
  ],
);

// 10. Presence Logs table (Time-of-Day x Day-of-Week study activity)
export const presenceLogs = pgTable(
  'presence_logs',
  {
    id: text('id').primaryKey(),
    userUid: text('user_uid')
      .notNull()
      .references(() => users.uid, { onDelete: 'cascade' }),
    userName: text('user_name').notNull(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    dayOfWeek: text('day_of_week').notNull(), // Mon..Sun
    timeBlock: text('time_block').notNull(), // 00-04..20-24
    weekKey: text('week_key').notNull(), // YYYY-Www
    minutes: integer('minutes').notNull().default(0),
    eventCount: integer('event_count').notNull().default(0),
    lastActivityType: text('last_activity_type').notNull().default('study_session'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('presence_logs_bucket_idx').on(
      table.userUid,
      table.courseId,
      table.weekKey,
      table.dayOfWeek,
      table.timeBlock,
    ),
  ],
);

// Relational definitions
export const usersRelations = relations(users, ({ many }) => ({
  authoredCourses: many(courses),
  enrollments: many(enrollments),
  lessonProgress: many(lessonProgress),
  quizSubmissions: many(quizSubmissions),
  forumPosts: many(forumPosts),
  forumReplies: many(forumReplies),
  presenceLogs: many(presenceLogs),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  instructor: one(users, {
    fields: [courses.instructorUid],
    references: [users.uid],
  }),
  lessons: many(lessons),
  enrollments: many(enrollments),
  quizSubmissions: many(quizSubmissions),
  forumPosts: many(forumPosts),
  presenceLogs: many(presenceLogs),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  course: one(courses, {
    fields: [lessons.courseId],
    references: [courses.id],
  }),
  progressRecords: many(lessonProgress),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  user: one(users, {
    fields: [enrollments.userUid],
    references: [users.uid],
  }),
  course: one(courses, {
    fields: [enrollments.courseId],
    references: [courses.id],
  }),
}));

export const quizSubmissionsRelations = relations(quizSubmissions, ({ one }) => ({
  user: one(users, {
    fields: [quizSubmissions.userUid],
    references: [users.uid],
  }),
  course: one(courses, {
    fields: [quizSubmissions.courseId],
    references: [courses.id],
  }),
}));

export const forumPostsRelations = relations(forumPosts, ({ one, many }) => ({
  course: one(courses, {
    fields: [forumPosts.courseId],
    references: [courses.id],
  }),
  author: one(users, {
    fields: [forumPosts.authorUid],
    references: [users.uid],
  }),
  replies: many(forumReplies),
}));

export const forumRepliesRelations = relations(forumReplies, ({ one }) => ({
  post: one(forumPosts, {
    fields: [forumReplies.postId],
    references: [forumPosts.id],
  }),
  author: one(users, {
    fields: [forumReplies.authorUid],
    references: [users.uid],
  }),
}));
