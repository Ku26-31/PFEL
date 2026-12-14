import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  courses,
  enrollments,
  forumPosts,
  forumReplies,
  forumVotes,
  lessonProgress,
  lessons,
  presenceLogs,
  quizSubmissions,
  users,
  type LessonAttachmentJson,
  type LessonQuizJson,
} from './schema.ts';
import {
  DEMO_USERS,
  SEED_COURSES,
  SEED_ENROLLMENTS,
  SEED_LESSONS,
  SEED_POSTS,
  SEED_PRESENCE_LOGS,
  SEED_REPLIES,
} from '../data/seedData.ts';
import type {
  Course,
  CourseStatus,
  DayOfWeek,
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
  TimeBlock,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types/kagglearn.ts';
import {
  calculateCourseProgress,
  canAccessCourseForum,
  computeVoteDelta,
  getCurrentWeekKey,
  getDayOfWeekFromDate,
  getTimeBlockFromDate,
  gradeQuizSubmission,
  slugify,
} from '../utils/logic.ts';

const ADMIN_EMAIL = 'reguig763@gmail.com';

const COURSE_QUIZ_BANKS: Record<string, QuizQuestion[]> = {
  'course-python-ds': [
    {
      id: 'q-py-1',
      question: 'Why does vectorized NumPy computation outperform native Python loops on 1M float64 rows?',
      options: [
        'Python loops are disallowed inside Jupyter kernels',
        'Contiguous C-level memory buffers execute tight SIMD loops without per-element interpreter dispatch',
        'NumPy automatically offloads every operation to a remote GPU cluster',
        'NumPy converts all floats to 8-bit strings before computing',
      ],
      correctIndex: 1,
      explanation: 'NumPy arrays store homogeneous values in contiguous memory, enabling compiled C/SIMD loops without Python bytecode dispatch per item.',
    },
    {
      id: 'q-py-2',
      question: 'When should a StandardScaler or imputer be fit in a cross-validated tabular pipeline?',
      options: [
        'Once on the combined train + test dataset before splitting',
        'Inside each training fold only, then applied via .transform() to validation/test folds',
        'Only on the test split so metrics stay conservative',
        'Never; scalers should use hard-coded mean=0 and std=1',
      ],
      correctIndex: 1,
      explanation: 'Fitting preprocessors on the full dataset leaks validation statistics into training; ColumnTransformer + Pipeline fits strictly on each train fold.',
    },
    {
      id: 'q-py-3',
      question: 'What is the primary risk of encoding a 50,000-category zip code column with dense OneHotEncoder?',
      options: [
        'It guarantees 100% validation accuracy',
        'Massive memory blowup (OOM) and high-dimensional sparsity without regularization',
        'Scikit-learn deletes rows with unique zip codes',
        'It converts numeric target labels into strings',
      ],
      correctIndex: 1,
      explanation: 'Dense one-hot matrices on high-cardinality features explode RAM; use sparse matrices, min_frequency grouping, or out-of-fold target encoding.',
    },
    {
      id: 'q-py-4',
      question: 'Which practice makes a tabular ML experiment reproducible across teammates?',
      options: [
        'Relying on system wall-clock time as the random seed',
        'Pinning random seeds, package versions, deterministic splits, and immutable raw data paths',
        'Deleting validation metrics after training completes',
        'Shuffling test labels before computing AUC',
      ],
      correctIndex: 1,
      explanation: 'Reproducible pipelines fix seeds, lock dependencies, version splits, and keep raw inputs immutable.',
    },
  ],
  'course-ml-systems': [
    {
      id: 'q-ml-1',
      question: 'Which cross-validation scheme prevents temporal leakage on daily retail sales forecasting?',
      options: ['Random KFold with shuffle=True', 'TimeSeriesSplit (expanding or rolling forward windows)', 'LeaveOneOut on future dates', 'StratifiedKFold by store ID only'],
      correctIndex: 1,
      explanation: 'TimeSeriesSplit guarantees validation folds always occur strictly after training timestamps.',
    },
    {
      id: 'q-ml-2',
      question: 'In gradient boosted trees, lowering learning_rate while increasing n_estimators with early stopping primarily helps by:',
      options: ['Taking smaller, better-regularized boosting steps that generalize better', 'Removing the need for a validation set', 'Making trees infinitely deep', 'Disabling feature subsampling'],
      correctIndex: 0,
      explanation: 'Shrinkage (smaller learning rate) with early stopping prevents individual trees from overfitting residual noise.',
    },
    {
      id: 'q-ml-3',
      question: 'Which metric directly evaluates how well predicted probabilities match true empirical frequencies?',
      options: ['ROC-AUC alone', 'Brier Score / Calibration Reliability Curve', 'Training wall-clock seconds', 'Feature count'],
      correctIndex: 1,
      explanation: 'ROC-AUC only measures ranking; Brier score and reliability curves assess actual probability calibration.',
    },
    {
      id: 'q-ml-4',
      question: 'Why should GroupKFold be used when multiple rows belong to the same patient or user?',
      options: ['To ensure every patient appears in both train and validation', 'To prevent entity leakage where a model memorizes patient-specific traits across splits', 'To double the dataset size', 'To sort labels alphabetically'],
      correctIndex: 1,
      explanation: 'GroupKFold keeps all records for a given entity strictly in either train or validation.',
    },
  ],
  'course-distributed-sql': [
    {
      id: 'q-sql-1',
      question: 'In EXPLAIN ANALYZE, why does wrapping an indexed timestamp column in DATE(created_at) = ... hurt performance?',
      options: ['It makes the predicate non-sargable, preventing B-Tree range index / zone-map pruning', 'SQL engines cannot compare dates', 'It doubles network bandwidth automatically', 'It deletes the index'],
      correctIndex: 0,
      explanation: 'Applying a function to the indexed column forces a full scan; use an explicit range `created_at >= ... AND created_at < ...`.',
    },
    {
      id: 'q-sql-2',
      question: 'Why are columnar formats like Parquet faster than row-oriented CSV/JSON for analytical aggregations?',
      options: ['Parquet reads only referenced columns and leverages per-row-group min/max zone maps and compression', 'Parquet stores everything in plain text', 'Parquet disables SQL WHERE clauses', 'Parquet skips JOIN keys'],
      correctIndex: 0,
      explanation: 'Column pruning, dictionary/RLE encoding, and min/max statistics drastically reduce I/O for OLAP queries.',
    },
    {
      id: 'q-sql-3',
      question: 'What does `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` specify in a SQL window function?',
      options: ['A fixed 7-row rolling physical window frame ordered by the OVER clause', 'A filter that deletes 6 rows from the table', 'A cross join of 6 tables', 'A limit of 6 total output rows'],
      correctIndex: 0,
      explanation: 'Explicit ROWS frame clauses define exact sliding windows without accidental peer-row grouping from RANGE.',
    },
  ],
  'course-applied-nlp': [
    {
      id: 'q-nlp-1',
      question: 'Why build a TF-IDF + Logistic Regression baseline before fine-tuning a Transformer?',
      options: ['It establishes a fast, interpretable benchmark and catches label/split issues in seconds', 'Transformers cannot classify text', 'TF-IDF requires more GPUs than BERT', 'Baselines are only for images'],
      correctIndex: 0,
      explanation: 'Strong linear baselines validate data quality quickly and quantify whether heavy neural models truly justify their compute cost.',
    },
    {
      id: 'q-nlp-2',
      question: 'In scaled dot-product attention, why are QK^T dot products divided by sqrt(d_k)?',
      options: ['To keep dot-product variance near 1 so softmax does not saturate into tiny gradients', 'To remove positional embeddings', 'To double sequence length', 'To convert floats to integers'],
      correctIndex: 0,
      explanation: 'Without scaling by sqrt(d_k), large-dimension dot products push softmax into flat regions with vanishing gradients.',
    },
    {
      id: 'q-nlp-3',
      question: 'On an imbalanced 5-class text classification benchmark, which metric best exposes poor minority-class recall?',
      options: ['Macro-F1 alongside per-class precision/recall', 'Raw accuracy alone', 'Vocabulary size', 'Batch size'],
      correctIndex: 0,
      explanation: 'Macro-F1 weights every class equally regardless of support, preventing majority classes from masking minority failures.',
    },
  ],
};

const COURSE_OBJECTIVES: Record<string, string[]> = {
  'course-python-ds': [
    'Replace slow Python loops with vectorized NumPy broadcasting and memory-efficient dtypes.',
    'Build leakage-free preprocessing pipelines using scikit-learn ColumnTransformer.',
    'Audit tabular datasets for missingness mechanisms, cardinality drift, and outliers.',
    'Package deterministic experiments with fixed random seeds and reproducible checks.',
  ],
  'course-ml-systems': [
    'Select StratifiedKFold, GroupKFold, or TimeSeriesSplit to match production evaluation.',
    'Tune gradient boosted trees using shrinkage, leaf constraints, and early stopping.',
    'Evaluate probability calibration with Brier score, log-loss, and reliability curves.',
  ],
  'course-distributed-sql': [
    'Read EXPLAIN ANALYZE query plans to spot full scans, shuffles, and hash spills.',
    'Design Parquet partitioning and sargable range predicates for zone-map pruning.',
    'Write analytical SQL window functions with explicit frame bounds for rolling cohorts.',
  ],
  'course-applied-nlp': [
    'Establish fast, interpretable TF-IDF + linear baselines before deep fine-tuning.',
    'Understand scaled dot-product attention and Q/K/V context weighting.',
    'Benchmark retrieval and classification models with macro-F1, MRR, and bootstrap tests.',
  ],
};

function sanitizeDbError(context: string, error: unknown): never {
  console.error(`[DB] ${context}:`, error);
  throw new Error('Database query failed. Please try again later.', { cause: error });
}

function toTs(d: Date | null | undefined): number {
  return d ? d.getTime() : Date.now();
}

function mapAttachmentToDb(att: LessonAttachment, uploadedBy: string): LessonAttachmentJson {
  const mediaType: LessonAttachmentJson['mediaType'] =
    att.mediaType === 'other' ? 'document' : att.mediaType;
  return {
    id: att.id,
    fileName: att.fileName,
    mimeType: att.mimeType,
    sizeBytes: att.sizeBytes,
    storageUrl: att.storageUrl,
    mediaType,
    uploadedAt: new Date(att.uploadedAt ?? Date.now()).toISOString(),
    uploadedBy,
  };
}

function mapAttachmentFromDb(att: LessonAttachmentJson): LessonAttachment {
  const mediaType: LessonAttachment['mediaType'] =
    att.mediaType === 'pdf' || att.mediaType === 'slides' ? 'document' : att.mediaType;
  return {
    id: att.id,
    fileName: att.fileName,
    mimeType: att.mimeType,
    sizeBytes: att.sizeBytes,
    storageUrl: att.storageUrl,
    mediaType,
    uploadedAt: att.uploadedAt ? Date.parse(att.uploadedAt) || Date.now() : Date.now(),
  };
}

function mapUserRow(row: typeof users.$inferSelect): UserProfile {
  return {
    uid: row.uid,
    displayName: row.displayName,
    email: row.email,
    photoURL: row.photoUrl,
    role: (row.role as UserRole) || 'student',
    status: (row.status as UserStatus) || 'active',
    bio: row.bio,
    headline: row.headline,
    department: row.department,
    onboardingCompleted: row.onboardingCompleted,
    createdAt: toTs(row.createdAt),
    updatedAt: toTs(row.updatedAt),
  };
}

function mapPublicProfile(row: typeof users.$inferSelect): PublicProfile {
  return {
    uid: row.uid,
    displayName: row.displayName,
    photoURL: row.photoUrl,
    role: (row.role as UserRole) || 'student',
    status: (row.status as UserStatus) || 'active',
    bio: row.bio,
    headline: row.headline,
    department: row.department,
    createdAt: toTs(row.createdAt),
    updatedAt: toTs(row.updatedAt),
  };
}

function normalizeLessonQuiz(raw: LessonQuizJson | LessonQuizJson[] | null | undefined, lessonId: string): QuizQuestion[] {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length >= 2)
    .map((q, idx) => ({
      id: q.id || `q-${lessonId}-${idx + 1}`,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation || '',
    }));
}

export function collectCourseQuizQuestions(courseId: string, courseLessons: Lesson[]): QuizQuestion[] {
  const fromLessons: QuizQuestion[] = [];
  for (const lesson of courseLessons) {
    if (lesson.quiz && lesson.quiz.length > 0) {
      for (const q of lesson.quiz) {
        fromLessons.push(q);
      }
    }
  }
  const bank = COURSE_QUIZ_BANKS[courseId] || [];
  // Prefer rich course bank (3-4 questions) merged with any custom instructor-authored lesson questions
  if (fromLessons.length >= 3) return fromLessons;
  if (bank.length > 0) {
    const existingPrompts = new Set(fromLessons.map((q) => q.question.trim().toLowerCase()));
    const merged = [...fromLessons];
    for (const q of bank) {
      if (!existingPrompts.has(q.question.trim().toLowerCase())) {
        merged.push(q);
      }
    }
    return merged;
  }
  return fromLessons;
}

/**
 * Idempotently seeds all relational tables in PostgreSQL when empty or requested by Teacher/Admin.
 */
export async function ensureSeeded(force = false): Promise<{ seeded: boolean; count: number }> {
  try {
    if (!force) {
      const existing = await db.select({ id: courses.id }).from(courses).limit(1);
      if (existing.length > 0) {
        return { seeded: false, count: existing.length };
      }
    }

    // 1. Seed users (referenced by courses, enrollments, posts, presence)
    for (const u of DEMO_USERS) {
      await db
        .insert(users)
        .values({
          uid: u.uid,
          email: u.email,
          displayName: u.displayName,
          photoUrl: u.photoURL,
          role: u.role,
          headline: u.headline,
          bio: u.bio,
          department: u.department,
          onboardingCompleted: true,
          createdAt: new Date(u.createdAt),
          updatedAt: new Date(u.updatedAt),
        })
        .onConflictDoNothing({ target: users.uid });
    }

    // 2. Seed courses
    for (const c of SEED_COURSES) {
      await db
        .insert(courses)
        .values({
          id: c.id,
          slug: c.slug,
          title: c.title,
          subtitle: c.subtitle,
          description: c.description,
          objectives: COURSE_OBJECTIVES[c.id] ?? [],
          level: c.level,
          category: c.category,
          thumbnailUrl: c.thumbnailUrl || '',
          estimatedHours: c.estimatedHours,
          instructorUid: c.instructorId,
          instructorName: c.instructorName,
          status: c.published ? 'published' : 'draft',
          isSeeded: true,
          createdAt: new Date(c.createdAt),
          updatedAt: new Date(c.updatedAt),
        })
        .onConflictDoNothing({ target: courses.id });
    }

    // 3. Seed lessons
    for (const l of SEED_LESSONS) {
      const firstQuiz: LessonQuizJson | null =
        l.quiz && l.quiz.length > 0
          ? {
              question: l.quiz[0].question,
              options: l.quiz[0].options,
              correctIndex: l.quiz[0].correctIndex,
              explanation: l.quiz[0].explanation,
            }
          : null;
      await db
        .insert(lessons)
        .values({
          id: l.id,
          courseId: l.courseId,
          title: l.title,
          summary: l.summary,
          orderIndex: l.order,
          durationMinutes: l.durationMinutes,
          contentMarkdown: l.markdownContent,
          mediaType: l.mediaType,
          mediaUrl: l.videoUrl || l.audioUrl || l.externalUrl || '',
          codeSnippet: l.codeSnippet || '',
          codeLanguage: l.codeLanguage || 'python',
          quiz: firstQuiz,
          attachments: (l.attachments || []).map((a) => mapAttachmentToDb(a, l.authorId)),
          createdByUid: l.authorId,
          createdAt: new Date(l.createdAt),
          updatedAt: new Date(l.updatedAt),
        })
        .onConflictDoNothing({ target: lessons.id });
    }

    // 4. Seed enrollments + normalized lesson_progress
    for (const e of SEED_ENROLLMENTS) {
      await db
        .insert(enrollments)
        .values({
          id: e.id,
          userUid: e.userId,
          courseId: e.courseId,
          status: e.status === 'completed' ? 'completed' : 'in_progress',
          progressPercent: e.progressPercent,
          lastLessonId: e.lastLessonId,
          enrolledAt: new Date(e.enrolledAt),
          updatedAt: new Date(e.updatedAt),
        })
        .onConflictDoNothing({ target: enrollments.id });

      for (const lessonId of e.completedLessonIds) {
        await db
          .insert(lessonProgress)
          .values({
            id: `${e.userId}_${lessonId}`,
            userUid: e.userId,
            courseId: e.courseId,
            lessonId,
            completed: true,
            quizScore: 100,
            completedAt: new Date(e.updatedAt),
            updatedAt: new Date(e.updatedAt),
          })
          .onConflictDoNothing({ target: lessonProgress.id });
      }
    }

    // 5. Seed forum posts
    const courseSlugById = new Map(SEED_COURSES.map((c) => [c.id, c.slug]));
    for (const p of SEED_POSTS) {
      await db
        .insert(forumPosts)
        .values({
          id: p.id,
          courseId: p.courseId,
          courseSlug: courseSlugById.get(p.courseId) || p.courseId,
          authorUid: p.authorId,
          authorName: p.authorName,
          authorRole: p.authorRole,
          title: p.title,
          body: p.body,
          flair: p.flair,
          isPinned: p.pinned,
          hasVerifiedAnswer: p.hasVerifiedAnswer,
          voteScore: p.voteScore,
          replyCount: p.replyCount,
          createdAt: new Date(p.createdAt),
          updatedAt: new Date(p.updatedAt),
        })
        .onConflictDoNothing({ target: forumPosts.id });
    }

    // 6. Seed forum replies
    for (const r of SEED_REPLIES) {
      await db
        .insert(forumReplies)
        .values({
          id: r.id,
          postId: r.postId,
          courseId: r.courseId,
          parentReplyId: r.parentReplyId || null,
          authorUid: r.authorId,
          authorName: r.authorName,
          authorRole: r.authorRole,
          body: r.body,
          isVerifiedAnswer: r.isVerifiedAnswer,
          voteScore: r.voteScore,
          createdAt: new Date(r.createdAt),
          updatedAt: new Date(r.updatedAt),
        })
        .onConflictDoNothing({ target: forumReplies.id });
    }

    // 7. Seed presence logs
    for (const pl of SEED_PRESENCE_LOGS) {
      await db
        .insert(presenceLogs)
        .values({
          id: pl.id,
          userUid: pl.userId,
          userName: pl.userName,
          courseId: pl.courseId,
          dayOfWeek: pl.dayOfWeek,
          timeBlock: pl.timeBlock,
          weekKey: pl.weekKey,
          minutes: pl.minutes,
          eventCount: pl.eventCount,
          lastActivityType: pl.actionType,
          updatedAt: new Date(pl.createdAt),
        })
        .onConflictDoNothing({ target: presenceLogs.id });
    }

    // 8. Seed initial one-attempt quiz submissions (leaving Python DS untaken for Nadia so users can test live!)
    await seedInitialQuizSubmissions();

    return { seeded: true, count: SEED_COURSES.length };
  } catch (error) {
    sanitizeDbError('ensureSeeded', error);
  }
}

async function seedInitialQuizSubmissions() {
  const existingSubs = await db.select({ id: quizSubmissions.id }).from(quizSubmissions).limit(1);
  if (existingSubs.length > 0) return;

  const seedSubs: Array<typeof quizSubmissions.$inferInsert> = [
    {
      id: 'course-applied-nlp_demo-student-01',
      courseId: 'course-applied-nlp',
      userUid: 'demo-student-01',
      answers: { 'q-nlp-1': 0, 'q-nlp-2': 0, 'q-nlp-3': 0 },
      correctCount: 3,
      totalQuestions: 3,
      scorePercent: 100,
      tier: 'Grandmaster',
      submittedAt: new Date(Date.now() - 2 * 86400_000),
    },
    {
      id: 'course-ml-systems_demo-student-01',
      courseId: 'course-ml-systems',
      userUid: 'demo-student-01',
      answers: { 'q-ml-1': 1, 'q-ml-2': 0, 'q-ml-3': 1, 'q-ml-4': 0 },
      correctCount: 3,
      totalQuestions: 4,
      scorePercent: 75,
      tier: 'Master',
      submittedAt: new Date(Date.now() - 86400_000),
    },
    {
      id: 'course-distributed-sql_demo-student-02',
      courseId: 'course-distributed-sql',
      userUid: 'demo-student-02',
      answers: { 'q-sql-1': 0, 'q-sql-2': 0, 'q-sql-3': 1 },
      correctCount: 2,
      totalQuestions: 3,
      scorePercent: 67,
      tier: 'Expert',
      submittedAt: new Date(Date.now() - 36_000_000),
    },
    {
      id: 'course-python-ds_demo-student-02',
      courseId: 'course-python-ds',
      userUid: 'demo-student-02',
      answers: { 'q-py-1': 1, 'q-py-2': 1, 'q-py-3': 0, 'q-py-4': 0 },
      correctCount: 2,
      totalQuestions: 4,
      scorePercent: 50,
      tier: 'Contributor',
      submittedAt: new Date(Date.now() - 72_000_000),
    },
  ];

  for (const s of seedSubs) {
    await db
      .insert(quizSubmissions)
      .values(s)
      .onConflictDoNothing({ target: [quizSubmissions.courseId, quizSubmissions.userUid] });
  }
}

export async function getOrCreateFirebaseUser(params: {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
}): Promise<UserProfile> {
  try {
    await ensureSeeded(false);

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, params.uid))
      .limit(1);

    if (existing.length > 0) {
      return mapUserRow(existing[0]);
    }

    // If a seeded admin account already uses this email, link/update gracefully or upsert by uid
    const isBootstrapAdmin = params.email.toLowerCase() === ADMIN_EMAIL;
    const emailConflict = params.email
      ? await db.select().from(users).where(eq(users.email, params.email)).limit(1)
      : [];

    if (emailConflict.length > 0) {
      // Return the existing profile bound to that email (e.g. bootstrap admin) or create with unique fallback email
      if (isBootstrapAdmin && emailConflict[0].uid === 'admin-pfel-01') {
        const safeEmail = `${params.uid}+${params.email}`;
        const inserted = await db
          .insert(users)
          .values({
            uid: params.uid,
            email: safeEmail,
            displayName: params.displayName || 'Sami Reguig',
            photoUrl: params.photoURL || '',
            role: 'admin',
            headline: 'Platform Administrator · PFEL',
            bio: 'PFEL Learning Hub administrator.',
            department: 'Academic Infrastructure',
            onboardingCompleted: false,
          })
          .onConflictDoUpdate({
            target: users.uid,
            set: { updatedAt: new Date() },
          })
          .returning();
        return mapUserRow(inserted[0]);
      }
    }

    const fallbackName = params.displayName || params.email.split('@')[0] || 'Learner';
    const inserted = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email || `${params.uid}@pfel.local`,
        displayName: fallbackName,
        photoUrl: params.photoURL || '',
        role: isBootstrapAdmin ? 'admin' : 'student',
        headline: isBootstrapAdmin ? 'Platform Administrator' : 'PFEL Learner',
        bio: '',
        department: 'PFEL',
        onboardingCompleted: false,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { updatedAt: new Date() },
      })
      .returning();

    return mapUserRow(inserted[0]);
  } catch (error) {
    sanitizeDbError('getOrCreateFirebaseUser', error);
  }
}

export async function getUserByUid(uid: string): Promise<UserProfile | null> {
  try {
    await ensureSeeded(false);
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows.length > 0 ? mapUserRow(rows[0]) : null;
  } catch (error) {
    sanitizeDbError('getUserByUid', error);
  }
}

/**
 * Public catalog preview for the initial Auth & Enrollment onboarding gate.
 */
export async function getPublicCatalogPreview() {
  try {
    await ensureSeeded(false);
    const allCourses = await db.select().from(courses).orderBy(asc(courses.createdAt));
    const allLessons = await db
      .select({ id: lessons.id, courseId: lessons.courseId })
      .from(lessons);
    const allEnrollments = await db
      .select({ courseId: enrollments.courseId })
      .from(enrollments);

    const lessonCounts = new Map<string, number>();
    for (const l of allLessons) {
      lessonCounts.set(l.courseId, (lessonCounts.get(l.courseId) || 0) + 1);
    }
    const enrollCounts = new Map<string, number>();
    for (const e of allEnrollments) {
      enrollCounts.set(e.courseId, (enrollCounts.get(e.courseId) || 0) + 1);
    }

    const seedById = new Map(SEED_COURSES.map((c) => [c.id, c]));

    return allCourses.map((c) => {
      const seedMeta = seedById.get(c.id);
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        objectives: c.objectives || COURSE_OBJECTIVES[c.id] || [],
        level: c.level as KnowledgeLevel,
        category: c.category,
        thumbnailUrl: c.thumbnailUrl || seedMeta?.thumbnailUrl || '',
        instructorId: c.instructorUid || '',
        instructorName: c.instructorName,
        instructorTitle: seedMeta?.instructorTitle || 'Instructor',
        estimatedHours: c.estimatedHours,
        lessonCount: lessonCounts.get(c.id) || 0,
        enrolledCount: enrollCounts.get(c.id) || 0,
        tags: seedMeta?.tags || [c.category.toLowerCase()],
        published: c.status === 'published',
        createdAt: toTs(c.createdAt),
        updatedAt: toTs(c.updatedAt),
      } satisfies Course;
    });
  } catch (error) {
    sanitizeDbError('getPublicCatalogPreview', error);
  }
}

/**
 * Returns role-scoped relational data from PostgreSQL for the active actor.
 * - Student: personal enrollments, personal presence logs, public profiles only.
 * - Teacher: authored course roster (enrolled students + completion %), cohort presence logs, unanswered queue.
 * - Admin: full user directory (with emails for RBAC), full platform roster, full platform presence logs.
 */
export async function getBootstrapPayload(actor: {
  uid: string;
  email: string;
  name?: string;
  picture?: string;
  isTestAccount: boolean;
}) {
  try {
    await ensureSeeded(false);
    await seedInitialQuizSubmissions();

    const currentUser = actor.isTestAccount
      ? (await getUserByUid(actor.uid)) ||
        (await getOrCreateFirebaseUser({
          uid: actor.uid,
          email: `${actor.uid}@pfel.edu`,
          displayName: actor.uid,
        }))
      : await getOrCreateFirebaseUser({
          uid: actor.uid,
          email: actor.email,
          displayName: actor.name,
          photoURL: actor.picture,
        });

    const role = currentUser.role;

    const [
      allUsersRows,
      allCoursesRows,
      allLessonsRows,
      allEnrollRows,
      allProgressRows,
      allQuizSubRows,
      allPostsRows,
      allRepliesRows,
      userVoteRows,
      allPresenceRows,
    ] = await Promise.all([
      db.select().from(users).orderBy(asc(users.createdAt)),
      db.select().from(courses).orderBy(asc(courses.createdAt)),
      db.select().from(lessons).orderBy(asc(lessons.orderIndex)),
      db.select().from(enrollments),
      db.select().from(lessonProgress).where(eq(lessonProgress.completed, true)),
      db.select().from(quizSubmissions).orderBy(desc(quizSubmissions.submittedAt)),
      db.select().from(forumPosts).orderBy(desc(forumPosts.createdAt)),
      db.select().from(forumReplies).orderBy(asc(forumReplies.createdAt)),
      db.select().from(forumVotes).where(eq(forumVotes.userUid, currentUser.uid)),
      db.select().from(presenceLogs).orderBy(desc(presenceLogs.updatedAt)),
    ]);

    const userByUid = new Map(allUsersRows.map((u) => [u.uid, u]));
    const courseById = new Map(allCoursesRows.map((c) => [c.id, c]));
    const seedCourseById = new Map(SEED_COURSES.map((c) => [c.id, c]));

    const lessonsByCourse = new Map<string, Lesson[]>();
    for (const l of allLessonsRows) {
      const seedLesson = SEED_LESSONS.find((sl) => sl.id === l.id);
      const parsedQuiz = normalizeLessonQuiz(l.quiz, l.id);
      const quizList: QuizQuestion[] = parsedQuiz.length > 0 ? parsedQuiz : seedLesson?.quiz || [];

      const mapped: Lesson = {
        id: l.id,
        courseId: l.courseId,
        order: l.orderIndex,
        title: l.title,
        summary: l.summary,
        durationMinutes: l.durationMinutes,
        mediaType: (l.mediaType as MediaType) || 'markdown',
        markdownContent: l.contentMarkdown,
        videoUrl: l.mediaType === 'video' ? l.mediaUrl : undefined,
        audioUrl: l.mediaType === 'audio' ? l.mediaUrl : undefined,
        externalUrl:
          l.mediaType !== 'video' && l.mediaType !== 'audio'
            ? l.mediaUrl || undefined
            : seedLesson?.externalUrl,
        codeSnippet: l.codeSnippet || undefined,
        codeLanguage: l.codeLanguage || undefined,
        attachments: (l.attachments || []).map(mapAttachmentFromDb),
        quiz: quizList,
        authorId: l.createdByUid || '',
        createdAt: toTs(l.createdAt),
        updatedAt: toTs(l.updatedAt),
      };
      const arr = lessonsByCourse.get(l.courseId) || [];
      arr.push(mapped);
      lessonsByCourse.set(l.courseId, arr);
    }

    const enrollCountByCourse = new Map<string, number>();
    for (const e of allEnrollRows) {
      if (userByUid.get(e.userUid)?.role === 'student') {
        enrollCountByCourse.set(e.courseId, (enrollCountByCourse.get(e.courseId) || 0) + 1);
      }
    }

    const mappedCourses: Course[] = allCoursesRows.map((c) => {
      const seedMeta = seedCourseById.get(c.id);
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        objectives:
          c.objectives && c.objectives.length > 0 ? c.objectives : COURSE_OBJECTIVES[c.id] || [],
        level: (c.level as KnowledgeLevel) || 'Beginner',
        category: c.category,
        thumbnailUrl: c.thumbnailUrl || seedMeta?.thumbnailUrl || '',
        instructorId: c.instructorUid || '',
        instructorName: c.instructorName,
        instructorTitle: seedMeta?.instructorTitle || 'Instructor',
        estimatedHours: c.estimatedHours,
        lessonCount: lessonsByCourse.get(c.id)?.length || 0,
        enrolledCount: enrollCountByCourse.get(c.id) || 0,
        tags: seedMeta?.tags || [c.category.toLowerCase()],
        published: c.status === 'published',
        status: (c.status as CourseStatus) || 'published',
        featured: Boolean(c.featured),
        createdAt: toTs(c.createdAt),
        updatedAt: toTs(c.updatedAt),
      };
    });

    // Build course quiz banks (3-4 questions per course for one-attempt grading)
    const courseQuizzes: Record<string, QuizQuestion[]> = {};
    for (const c of mappedCourses) {
      courseQuizzes[c.id] = collectCourseQuizQuestions(c.id, lessonsByCourse.get(c.id) || []);
    }

    // Build completedLessonIds per (userUid, courseId)
    const completedMap = new Map<string, string[]>();
    for (const lp of allProgressRows) {
      const key = `${lp.userUid}_${lp.courseId}`;
      const list = completedMap.get(key) || [];
      list.push(lp.lessonId);
      completedMap.set(key, list);
    }

    // Build quiz submissions lookup + author badges map (for Forum Author Flairs)
    const quizSubByCourseUser = new Map<string, QuizSubmission>();
    const authorBadges: Record<
      string,
      Record<string, { tier: KaggleTier; scorePercent: number }>
    > = {};
    const allMappedQuizSubs: QuizSubmission[] = allQuizSubRows.map((qs) => {
      const mapped: QuizSubmission = {
        id: qs.id,
        courseId: qs.courseId,
        userId: qs.userUid,
        answers: (qs.answers as Record<string, number>) || {},
        correctCount: qs.correctCount,
        totalQuestions: qs.totalQuestions,
        scorePercent: qs.scorePercent,
        tier: (qs.tier as KaggleTier) || 'Novice',
        submittedAt: toTs(qs.submittedAt),
      };
      quizSubByCourseUser.set(`${qs.courseId}_${qs.userUid}`, mapped);
      if (!authorBadges[qs.userUid]) authorBadges[qs.userUid] = {};
      authorBadges[qs.userUid][qs.courseId] = {
        tier: mapped.tier,
        scorePercent: mapped.scorePercent,
      };
      return mapped;
    });

    // Build lastActiveAt lookup from presence logs
    const lastActiveByUserCourse = new Map<string, number>();
    for (const pl of allPresenceRows) {
      const key = `${pl.userUid}_${pl.courseId}`;
      const ts = toTs(pl.updatedAt);
      if (!lastActiveByUserCourse.has(key) || ts > (lastActiveByUserCourse.get(key) || 0)) {
        lastActiveByUserCourse.set(key, ts);
      }
    }

    // Current user's enrollments (STRICTLY student-only; teachers & admins never have enrollments)
    const myEnrollments: Enrollment[] =
      role === 'student'
        ? allEnrollRows
            .filter((e) => e.userUid === currentUser.uid)
            .map((e) => {
              const completedLessonIds = completedMap.get(`${e.userUid}_${e.courseId}`) || [];
              const total = lessonsByCourse.get(e.courseId)?.length || 0;
              const calc = calculateCourseProgress(completedLessonIds, total);
              return {
                id: e.id,
                courseId: e.courseId,
                userId: e.userUid,
                completedLessonIds,
                progressPercent: total > 0 ? calc.progressPercent : e.progressPercent,
                lastLessonId: e.lastLessonId || '',
                status: calc.status,
                enrolledAt: toTs(e.enrolledAt),
                updatedAt: toTs(e.updatedAt),
              };
            })
        : [];

    const enrolledCourseIdSet = new Set(myEnrollments.map((e) => e.courseId));
    const ownedCourseIdSet = new Set(
      mappedCourses.filter((c) => c.instructorId === currentUser.uid).map((c) => c.id),
    );

    // Strictly determine which course forums the current actor is permitted to access
    const accessibleForumCourseIds = mappedCourses
      .filter((c) =>
        canAccessCourseForum({
          role,
          userUid: currentUser.uid,
          courseId: c.id,
          courseInstructorId: c.instructorId,
          enrolledCourseIds: enrolledCourseIdSet,
        }),
      )
      .map((c) => c.id);
    const accessibleForumSet = new Set(accessibleForumCourseIds);

    // Role-scoped quiz submissions
    const visibleQuizSubmissions: QuizSubmission[] =
      role === 'admin'
        ? allMappedQuizSubs
        : role === 'teacher'
          ? allMappedQuizSubs.filter((qs) => ownedCourseIdSet.has(qs.courseId))
          : allMappedQuizSubs.filter((qs) => qs.userId === currentUser.uid);

    // Role-specific student gradebook roster:
    // - Student: empty
    // - Teacher: ONLY students enrolled in courses created by this teacher
    // - Admin: platform-wide roster
    const roster: RosterEntry[] =
      role === 'student'
        ? []
        : allEnrollRows
            .filter(
              (e) =>
                userByUid.get(e.userUid)?.role === 'student' &&
                (role === 'admin' ? true : ownedCourseIdSet.has(e.courseId)),
            )
            .map((e) => {
              const student = userByUid.get(e.userUid);
              const course = courseById.get(e.courseId);
              const completedLessonIds = completedMap.get(`${e.userUid}_${e.courseId}`) || [];
              const total = lessonsByCourse.get(e.courseId)?.length || 0;
              const calc = calculateCourseProgress(completedLessonIds, total);
              const qSub = quizSubByCourseUser.get(`${e.courseId}_${e.userUid}`);
              const lastAct = Math.max(
                toTs(e.updatedAt),
                lastActiveByUserCourse.get(`${e.userUid}_${e.courseId}`) || 0,
                qSub?.submittedAt || 0,
              );
              return {
                enrollmentId: e.id,
                courseId: e.courseId,
                courseTitle: course?.title || e.courseId,
                userId: e.userUid,
                studentName: student?.displayName || e.userUid,
                studentEmail:
                  role === 'admin' || (student && student.uid.startsWith('demo-'))
                    ? student?.email
                    : undefined,
                studentHeadline: student?.headline || 'Student',
                progressPercent: total > 0 ? calc.progressPercent : e.progressPercent,
                completedLessons: completedLessonIds.length,
                totalLessons: total,
                status: calc.status,
                quizScorePercent: qSub ? qSub.scorePercent : null,
                quizTier: qSub ? qSub.tier : null,
                quizSubmittedAt: qSub ? qSub.submittedAt : null,
                lastActiveAt: lastAct,
                updatedAt: toTs(e.updatedAt),
              };
            })
            .sort((a, b) => b.lastActiveAt - a.lastActiveAt);

    // Strictly scope forum posts & replies to courses the actor has forum access to
    const mappedPosts: ForumPost[] = allPostsRows
      .filter((p) => accessibleForumSet.has(p.courseId))
      .map((p) => ({
        id: p.id,
        courseId: p.courseId,
        authorId: p.authorUid,
        authorName: p.authorName,
        authorRole: (p.authorRole as UserRole) || 'student',
        title: p.title,
        body: p.body,
        flair: (p.flair as ForumFlair) || 'Question',
        pinned: p.isPinned,
        locked: Boolean(p.isLocked),
        flagged: Boolean(p.isFlagged),
        hasVerifiedAnswer: p.hasVerifiedAnswer,
        voteScore: p.voteScore,
        replyCount: p.replyCount,
        createdAt: toTs(p.createdAt),
        updatedAt: toTs(p.updatedAt),
      }));

    const mappedReplies: ForumReply[] = allRepliesRows
      .filter((r) => accessibleForumSet.has(r.courseId))
      .map((r) => ({
        id: r.id,
        courseId: r.courseId,
        postId: r.postId,
        parentReplyId: r.parentReplyId || '',
        authorId: r.authorUid,
        authorName: r.authorName,
        authorRole: (r.authorRole as UserRole) || 'student',
        body: r.body,
        voteScore: r.voteScore,
        isVerifiedAnswer: r.isVerifiedAnswer,
        createdAt: toTs(r.createdAt),
        updatedAt: toTs(r.updatedAt),
      }));

    const userVotesMap: Record<string, 1 | -1> = {};
    for (const v of userVoteRows) {
      userVotesMap[`${v.targetType}:${v.targetId}`] = v.value === -1 ? -1 : 1;
    }

    // Scope presence logs: Student sees own; Teacher sees owned courses; Admin sees global platform
    const scopedPresenceRows =
      role === 'admin'
        ? allPresenceRows
        : role === 'teacher'
          ? allPresenceRows.filter((pl) => ownedCourseIdSet.has(pl.courseId))
          : allPresenceRows.filter((pl) => pl.userUid === currentUser.uid);

    const mappedPresence: PresenceLog[] = scopedPresenceRows.map((pl) => ({
      id: pl.id,
      userId: pl.userUid,
      userName: pl.userName,
      courseId: pl.courseId,
      courseTitle: courseById.get(pl.courseId)?.title || pl.courseId,
      dayOfWeek: pl.dayOfWeek as DayOfWeek,
      timeBlock: pl.timeBlock as TimeBlock,
      weekKey: pl.weekKey,
      minutes: pl.minutes,
      eventCount: pl.eventCount,
      actionType: (pl.lastActivityType as PresenceActionType) || 'study_session',
      createdAt: toTs(pl.updatedAt),
    }));

    const publicProfiles: PublicProfile[] = allUsersRows.map(mapPublicProfile);
    const adminUsers: UserProfile[] =
      role === 'admin'
        ? allUsersRows.map((u) => {
            const isRealUser =
              !u.uid.startsWith('demo-') && !u.uid.startsWith('faculty-') && u.uid !== 'admin-pfel-01';
            if (actor.isTestAccount && isRealUser) {
              return { ...mapUserRow(u), email: 'hidden@pfel.edu' };
            }
            return mapUserRow(u);
          })
        : [];

    const lessonsRecord: Record<string, Lesson[]> = {};
    for (const [cid, list] of lessonsByCourse.entries()) {
      lessonsRecord[cid] = list;
    }

    return {
      currentUser,
      courses: mappedCourses,
      lessonsByCourse: lessonsRecord,
      courseQuizzes,
      quizSubmissions: visibleQuizSubmissions,
      authorBadges,
      accessibleForumCourseIds,
      enrollments: myEnrollments,
      roster,
      posts: mappedPosts,
      replies: mappedReplies,
      userVotes: userVotesMap,
      presenceLogs: mappedPresence,
      publicProfiles,
      adminUsers,
    };
  } catch (error) {
    sanitizeDbError('getBootstrapPayload', error);
  }
}

export async function completeUserOnboarding(params: {
  uid: string;
  displayName?: string;
  headline?: string;
  department?: string;
  role?: UserRole;
  courseIds: string[];
  allowRoleSelection: boolean;
}) {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, params.uid)).limit(1);
    if (existing.length === 0) {
      throw new Error('User profile not found.');
    }

    const current = existing[0];
    // Never allow self-escalation to admin during onboarding unless already admin
    let nextRole = current.role;
    if (params.allowRoleSelection && params.role && (params.role === 'student' || params.role === 'teacher')) {
      if (current.role !== 'admin') {
        nextRole = params.role;
      }
    }

    await db
      .update(users)
      .set({
        displayName: params.displayName?.trim() || current.displayName,
        headline: params.headline?.trim() || current.headline,
        department: params.department?.trim() || current.department,
        role: nextRole,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, params.uid));

    // Batch enroll in selected courses ONLY for student accounts
    if (nextRole === 'student' && params.courseIds.length > 0) {
      const validCourses = await db
        .select({ id: courses.id })
        .from(courses)
        .where(inArray(courses.id, params.courseIds));

      for (const c of validCourses) {
        const firstLesson = await db
          .select({ id: lessons.id })
          .from(lessons)
          .where(eq(lessons.courseId, c.id))
          .orderBy(asc(lessons.orderIndex))
          .limit(1);

        await db
          .insert(enrollments)
          .values({
            id: `${c.id}_${params.uid}`,
            userUid: params.uid,
            courseId: c.id,
            status: 'enrolled',
            progressPercent: 0,
            lastLessonId: firstLesson[0]?.id || null,
          })
          .onConflictDoNothing({ target: [enrollments.userUid, enrollments.courseId] });
      }
    }

    return { ok: true };
  } catch (error) {
    sanitizeDbError('completeUserOnboarding', error);
  }
}

export async function enrollUserInCourse(userUid: string, courseId: string) {
  try {
    const firstLesson = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(eq(lessons.courseId, courseId))
      .orderBy(asc(lessons.orderIndex))
      .limit(1);

    const id = `${courseId}_${userUid}`;
    await db
      .insert(enrollments)
      .values({
        id,
        userUid,
        courseId,
        status: 'enrolled',
        progressPercent: 0,
        lastLessonId: firstLesson[0]?.id || null,
      })
      .onConflictDoNothing({ target: [enrollments.userUid, enrollments.courseId] });

    return { id, courseId, userUid };
  } catch (error) {
    sanitizeDbError('enrollUserInCourse', error);
  }
}

export async function toggleUserLessonCompletion(params: {
  userUid: string;
  courseId: string;
  lessonId: string;
  completed?: boolean;
  quizScore?: number;
}) {
  try {
    // Ensure enrollment exists first
    await enrollUserInCourse(params.userUid, params.courseId);

    const lpId = `${params.userUid}_${params.lessonId}`;
    const existing = await db
      .select()
      .from(lessonProgress)
      .where(eq(lessonProgress.id, lpId))
      .limit(1);

    const nextCompleted =
      typeof params.completed === 'boolean'
        ? params.completed
        : existing.length > 0
          ? !existing[0].completed
          : true;

    await db
      .insert(lessonProgress)
      .values({
        id: lpId,
        userUid: params.userUid,
        courseId: params.courseId,
        lessonId: params.lessonId,
        completed: nextCompleted,
        quizScore: params.quizScore ?? existing[0]?.quizScore ?? null,
        completedAt: nextCompleted ? new Date() : null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: lessonProgress.id,
        set: {
          completed: nextCompleted,
          quizScore: params.quizScore ?? existing[0]?.quizScore ?? null,
          completedAt: nextCompleted ? new Date() : null,
          updatedAt: new Date(),
        },
      });

    // Recompute course progress percentage from normalized tables
    const [courseLessons, completedRows] = await Promise.all([
      db.select({ id: lessons.id }).from(lessons).where(eq(lessons.courseId, params.courseId)),
      db
        .select({ lessonId: lessonProgress.lessonId })
        .from(lessonProgress)
        .where(
          and(
            eq(lessonProgress.userUid, params.userUid),
            eq(lessonProgress.courseId, params.courseId),
            eq(lessonProgress.completed, true),
          ),
        ),
    ]);

    const completedIds = completedRows.map((r) => r.lessonId);
    const calc = calculateCourseProgress(completedIds, courseLessons.length);

    await db
      .update(enrollments)
      .set({
        progressPercent: calc.progressPercent,
        status: calc.status === 'completed' ? 'completed' : 'in_progress',
        lastLessonId: params.lessonId,
        updatedAt: new Date(),
      })
      .where(and(eq(enrollments.userUid, params.userUid), eq(enrollments.courseId, params.courseId)));

    // Record presence event when completing a lesson
    if (nextCompleted) {
      await recordPresenceEvent({
        userUid: params.userUid,
        courseId: params.courseId,
        actionType: 'lesson_complete',
        minutes: 15,
      });
    }

    return {
      completed: nextCompleted,
      completedLessonIds: completedIds,
      progressPercent: calc.progressPercent,
      status: calc.status,
    };
  } catch (error) {
    sanitizeDbError('toggleUserLessonCompletion', error);
  }
}

export async function recordPresenceEvent(params: {
  userUid: string;
  courseId: string;
  actionType: PresenceActionType;
  minutes: number;
}) {
  try {
    const now = new Date();
    const dayOfWeek = getDayOfWeekFromDate(now);
    const timeBlock = getTimeBlockFromDate(now);
    const weekKey = getCurrentWeekKey(now);

    const userRow = await db
      .select({ displayName: users.displayName })
      .from(users)
      .where(eq(users.uid, params.userUid))
      .limit(1);

    const userName = userRow[0]?.displayName || 'Learner';
    const clampedMinutes = Math.max(1, Math.min(240, Math.round(params.minutes)));
    const bucketId = `${params.userUid}_${params.courseId}_${weekKey}_${dayOfWeek}_${timeBlock}`;

    await db
      .insert(presenceLogs)
      .values({
        id: bucketId,
        userUid: params.userUid,
        userName,
        courseId: params.courseId,
        dayOfWeek,
        timeBlock,
        weekKey,
        minutes: clampedMinutes,
        eventCount: 1,
        lastActivityType: params.actionType,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          presenceLogs.userUid,
          presenceLogs.courseId,
          presenceLogs.weekKey,
          presenceLogs.dayOfWeek,
          presenceLogs.timeBlock,
        ],
        set: {
          minutes: sql`${presenceLogs.minutes} + ${clampedMinutes}`,
          eventCount: sql`${presenceLogs.eventCount} + 1`,
          lastActivityType: params.actionType,
          updatedAt: now,
        },
      });

    return { ok: true, id: bucketId, dayOfWeek, timeBlock, weekKey };
  } catch (error) {
    sanitizeDbError('recordPresenceEvent', error);
  }
}

export async function upsertCourseRecord(params: {
  actorUid: string;
  actorName: string;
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
}) {
  try {
    const id = params.id || `course-${Date.now()}`;
    const slug = slugify(params.title) || id;

    const existing = params.id
      ? await db.select().from(courses).where(eq(courses.id, params.id)).limit(1)
      : [];

    if (existing.length > 0) {
      await db
        .update(courses)
        .set({
          title: params.title.trim(),
          subtitle: params.subtitle.trim(),
          description: params.description.trim(),
          objectives: params.objectives ?? existing[0].objectives,
          level: params.level,
          category: params.category.trim(),
          thumbnailUrl:
            params.thumbnailUrl !== undefined
              ? params.thumbnailUrl.trim()
              : existing[0].thumbnailUrl,
          estimatedHours: Math.max(1, Math.min(200, Math.round(params.estimatedHours))),
          status: params.published === false ? 'draft' : 'published',
          updatedAt: new Date(),
        })
        .where(eq(courses.id, params.id!));
      return { id: params.id! };
    }

    const uniqueSlug = await ensureUniqueCourseSlug(slug);
    await db.insert(courses).values({
      id,
      slug: uniqueSlug,
      title: params.title.trim(),
      subtitle: params.subtitle.trim(),
      description: params.description.trim(),
      objectives:
        params.objectives && params.objectives.length > 0
          ? params.objectives
          : ['Apply core concepts through practical coding exercises and quizzes.'],
      level: params.level,
      category: params.category.trim() || 'Data Science',
      thumbnailUrl: params.thumbnailUrl?.trim() || '/assets/courses/python-pipelines.jpg',
      estimatedHours: Math.max(1, Math.min(200, Math.round(params.estimatedHours))),
      instructorUid: params.actorUid,
      instructorName: params.actorName,
      status: params.published === false ? 'draft' : 'published',
      isSeeded: false,
    });
    return { id };
  } catch (error) {
    sanitizeDbError('upsertCourseRecord', error);
  }
}

async function ensureUniqueCourseSlug(baseSlug: string): Promise<string> {
  const existing = await db.select({ slug: courses.slug }).from(courses).where(eq(courses.slug, baseSlug)).limit(1);
  if (existing.length === 0) return baseSlug;
  return `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
}

export async function upsertLessonRecord(params: {
  actorUid: string;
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
  attachments?: LessonAttachment[];
  quiz?: QuizQuestion[];
}) {
  try {
    const id = params.id || `lesson-${Date.now()}`;
    const mediaUrl = params.videoUrl || params.audioUrl || params.externalUrl || '';
    const quizJson: LessonQuizJson[] | null =
      params.quiz && params.quiz.length > 0
        ? params.quiz.map((q, idx) => ({
            id: q.id || `q-${id}-${idx + 1}`,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
          }))
        : null;
    const attachmentsJson = (params.attachments || []).map((a) =>
      mapAttachmentToDb(a, params.actorUid),
    );

    const existing = params.id
      ? await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.id, params.id)).limit(1)
      : [];

    if (existing.length > 0) {
      await db
        .update(lessons)
        .set({
          title: params.title.trim(),
          summary: params.summary.trim(),
          orderIndex: Math.max(1, Math.round(params.order)),
          durationMinutes: Math.max(5, Math.min(300, Math.round(params.durationMinutes))),
          contentMarkdown: params.markdownContent,
          mediaType: params.mediaType,
          mediaUrl,
          codeSnippet: params.codeSnippet || '',
          codeLanguage: params.codeLanguage || 'python',
          quiz: quizJson,
          attachments: attachmentsJson,
          updatedAt: new Date(),
        })
        .where(eq(lessons.id, params.id!));
      return { id: params.id! };
    }

    await db.insert(lessons).values({
      id,
      courseId: params.courseId,
      title: params.title.trim(),
      summary: params.summary.trim(),
      orderIndex: Math.max(1, Math.round(params.order)),
      durationMinutes: Math.max(5, Math.min(300, Math.round(params.durationMinutes))),
      contentMarkdown: params.markdownContent,
      mediaType: params.mediaType,
      mediaUrl,
      codeSnippet: params.codeSnippet || '',
      codeLanguage: params.codeLanguage || 'python',
      quiz: quizJson,
      attachments: attachmentsJson,
      createdByUid: params.actorUid,
    });

    return { id };
  } catch (error) {
    sanitizeDbError('upsertLessonRecord', error);
  }
}

export async function createForumPostRecord(params: {
  courseId: string;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  title: string;
  body: string;
  flair: ForumFlair;
}) {
  try {
    const courseRow = await db
      .select({ slug: courses.slug })
      .from(courses)
      .where(eq(courses.id, params.courseId))
      .limit(1);

    const id = `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await db.insert(forumPosts).values({
      id,
      courseId: params.courseId,
      courseSlug: courseRow[0]?.slug || params.courseId,
      authorUid: params.authorUid,
      authorName: params.authorName,
      authorRole: params.authorRole,
      title: params.title.trim(),
      body: params.body.trim(),
      flair: params.flair,
      isPinned: false,
      hasVerifiedAnswer: false,
      voteScore: 1,
      replyCount: 0,
    });

    try {
      await recordPresenceEvent({
        userUid: params.authorUid,
        courseId: params.courseId,
        actionType: 'forum_post',
        minutes: 10,
      });
    } catch (presenceErr) {
      console.error('Non-fatal presence log error after forum post:', presenceErr);
    }

    return { id };
  } catch (error) {
    sanitizeDbError('createForumPostRecord', error);
  }
}

export async function createForumReplyRecord(params: {
  courseId: string;
  postId: string;
  parentReplyId?: string;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
}) {
  try {
    const id = `reply-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await db.insert(forumReplies).values({
      id,
      postId: params.postId,
      courseId: params.courseId,
      parentReplyId: params.parentReplyId || null,
      authorUid: params.authorUid,
      authorName: params.authorName,
      authorRole: params.authorRole,
      body: params.body.trim(),
      isVerifiedAnswer: false,
      voteScore: 1,
    });

    await db
      .update(forumPosts)
      .set({
        replyCount: sql`${forumPosts.replyCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(forumPosts.id, params.postId));

    try {
      await recordPresenceEvent({
        userUid: params.authorUid,
        courseId: params.courseId,
        actionType: 'forum_reply',
        minutes: 5,
      });
    } catch (presenceErr) {
      console.error('Non-fatal presence log error after forum reply:', presenceErr);
    }

    return { id };
  } catch (error) {
    sanitizeDbError('createForumReplyRecord', error);
  }
}

export async function castForumVote(params: {
  userUid: string;
  courseId: string;
  targetType: 'post' | 'reply';
  targetId: string;
  value: 1 | -1;
}) {
  try {
    const voteId = `${params.targetType}_${params.targetId}_${params.userUid}`;
    const existing = await db
      .select()
      .from(forumVotes)
      .where(eq(forumVotes.id, voteId))
      .limit(1);

    const prevVote: 1 | -1 | 0 = existing.length > 0 ? (existing[0].value === -1 ? -1 : 1) : 0;
    const { nextVote, scoreDelta } = computeVoteDelta(prevVote, params.value);

    if (nextVote === 0) {
      await db.delete(forumVotes).where(eq(forumVotes.id, voteId));
    } else {
      await db
        .insert(forumVotes)
        .values({
          id: voteId,
          targetType: params.targetType,
          targetId: params.targetId,
          courseId: params.courseId,
          userUid: params.userUid,
          value: nextVote,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: forumVotes.id,
          set: { value: nextVote, updatedAt: new Date() },
        });
    }

    if (params.targetType === 'post') {
      await db
        .update(forumPosts)
        .set({ voteScore: sql`${forumPosts.voteScore} + ${scoreDelta}` })
        .where(eq(forumPosts.id, params.targetId));
    } else {
      await db
        .update(forumReplies)
        .set({ voteScore: sql`${forumReplies.voteScore} + ${scoreDelta}` })
        .where(eq(forumReplies.id, params.targetId));
    }

    return { nextVote, scoreDelta };
  } catch (error) {
    sanitizeDbError('castForumVote', error);
  }
}

export async function togglePostPin(postId: string, pinned: boolean) {
  try {
    await db
      .update(forumPosts)
      .set({ isPinned: pinned, updatedAt: new Date() })
      .where(eq(forumPosts.id, postId));
    return { postId, pinned };
  } catch (error) {
    sanitizeDbError('togglePostPin', error);
  }
}

export async function toggleReplyVerified(postId: string, replyId: string, verified: boolean) {
  try {
    await db
      .update(forumReplies)
      .set({ isVerifiedAnswer: verified, updatedAt: new Date() })
      .where(eq(forumReplies.id, replyId));

    const remainingVerified = await db
      .select({ id: forumReplies.id })
      .from(forumReplies)
      .where(and(eq(forumReplies.postId, postId), eq(forumReplies.isVerifiedAnswer, true)))
      .limit(1);

    await db
      .update(forumPosts)
      .set({ hasVerifiedAnswer: remainingVerified.length > 0, updatedAt: new Date() })
      .where(eq(forumPosts.id, postId));

    return { postId, replyId, verified };
  } catch (error) {
    sanitizeDbError('toggleReplyVerified', error);
  }
}

export async function updateUserProfileRecord(
  uid: string,
  patch: { displayName?: string; headline?: string; bio?: string; department?: string },
) {
  try {
    await db
      .update(users)
      .set({
        ...(patch.displayName !== undefined ? { displayName: patch.displayName.trim() } : {}),
        ...(patch.headline !== undefined ? { headline: patch.headline.trim() } : {}),
        ...(patch.bio !== undefined ? { bio: patch.bio.trim() } : {}),
        ...(patch.department !== undefined ? { department: patch.department.trim() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid));
    return { ok: true };
  } catch (error) {
    sanitizeDbError('updateUserProfileRecord', error);
  }
}

export async function updateUserRoleRecord(targetUid: string, role: UserRole) {
  try {
    await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.uid, targetUid));
    return { uid: targetUid, role };
  } catch (error) {
    sanitizeDbError('updateUserRoleRecord', error);
  }
}

export async function updateUserStatusRecord(targetUid: string, status: UserStatus) {
  try {
    await db
      .update(users)
      .set({ status, updatedAt: new Date() })
      .where(eq(users.uid, targetUid));
    return { uid: targetUid, status };
  } catch (error) {
    sanitizeDbError('updateUserStatusRecord', error);
  }
}

export async function getCourseById(courseId: string) {
  try {
    const rows = await db.select().from(courses).where(eq(courses.id, courseId)).limit(1);
    return rows[0] || null;
  } catch (error) {
    sanitizeDbError('getCourseById', error);
  }
}

export async function getForumPostById(postId: string) {
  try {
    const rows = await db.select().from(forumPosts).where(eq(forumPosts.id, postId)).limit(1);
    return rows[0] || null;
  } catch (error) {
    sanitizeDbError('getForumPostById', error);
  }
}

export async function checkCourseForumAccess(actorUser: UserProfile, courseId: string): Promise<boolean> {
  if (actorUser.role === 'admin') return true;
  const course = await getCourseById(courseId);
  if (!course) return false;
  if (actorUser.role === 'teacher') {
    return course.instructorUid === actorUser.uid;
  }
  const enroll = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.userUid, actorUser.uid), eq(enrollments.courseId, courseId)))
    .limit(1);
  return enroll.length > 0;
}

export async function submitOneAttemptCourseQuiz(params: {
  userUid: string;
  courseId: string;
  answers: Record<string, number>;
}): Promise<{ ok: true; submission: QuizSubmission } | { ok: false; status: number; error: string }> {
  try {
    // 1. Check enrollment
    const enroll = await db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(and(eq(enrollments.userUid, params.userUid), eq(enrollments.courseId, params.courseId)))
      .limit(1);
    if (enroll.length === 0) {
      return { ok: false, status: 403, error: 'You must be enrolled in this course to take its quiz.' };
    }

    // 2. Enforce strict single-attempt immutability
    const existing = await db
      .select({ id: quizSubmissions.id })
      .from(quizSubmissions)
      .where(and(eq(quizSubmissions.courseId, params.courseId), eq(quizSubmissions.userUid, params.userUid)))
      .limit(1);
    if (existing.length > 0) {
      return {
        ok: false,
        status: 409,
        error: 'Single Attempt Only: you have already submitted this course quiz and cannot retake it.',
      };
    }

    // 3. Load authoritative questions from DB + course bank and grade strictly server-side
    const lessonRows = await db
      .select()
      .from(lessons)
      .where(eq(lessons.courseId, params.courseId))
      .orderBy(asc(lessons.orderIndex));

    const mappedLessons: Lesson[] = lessonRows.map((l) => ({
      id: l.id,
      courseId: l.courseId,
      order: l.orderIndex,
      title: l.title,
      summary: l.summary,
      durationMinutes: l.durationMinutes,
      mediaType: (l.mediaType as MediaType) || 'markdown',
      markdownContent: l.contentMarkdown,
      attachments: [],
      quiz: normalizeLessonQuiz(l.quiz, l.id),
      authorId: l.createdByUid || '',
      createdAt: toTs(l.createdAt),
      updatedAt: toTs(l.updatedAt),
    }));

    const questions = collectCourseQuizQuestions(params.courseId, mappedLessons);
    if (questions.length === 0) {
      return { ok: false, status: 400, error: 'This course does not have quiz questions configured yet.' };
    }

    const sanitizedAnswers: Record<string, number> = {};
    for (const q of questions) {
      const val = params.answers[q.id];
      if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < q.options.length) {
        sanitizedAnswers[q.id] = val;
      }
    }

    const graded = gradeQuizSubmission(questions, sanitizedAnswers);
    const id = `${params.courseId}_${params.userUid}`;
    const now = new Date();

    const inserted = await db
      .insert(quizSubmissions)
      .values({
        id,
        courseId: params.courseId,
        userUid: params.userUid,
        answers: sanitizedAnswers,
        correctCount: graded.correctCount,
        totalQuestions: graded.totalQuestions,
        scorePercent: graded.scorePercent,
        tier: graded.tier,
        submittedAt: now,
      })
      .onConflictDoNothing({ target: [quizSubmissions.courseId, quizSubmissions.userUid] })
      .returning();

    if (inserted.length === 0) {
      return {
        ok: false,
        status: 409,
        error: 'Single Attempt Only: you have already submitted this course quiz.',
      };
    }

    await recordPresenceEvent({
      userUid: params.userUid,
      courseId: params.courseId,
      actionType: 'lesson_complete',
      minutes: 20,
    });

    const row = inserted[0];
    return {
      ok: true,
      submission: {
        id: row.id,
        courseId: row.courseId,
        userId: row.userUid,
        answers: (row.answers as Record<string, number>) || {},
        correctCount: row.correctCount,
        totalQuestions: row.totalQuestions,
        scorePercent: row.scorePercent,
        tier: row.tier as KaggleTier,
        submittedAt: toTs(row.submittedAt),
      },
    };
  } catch (error) {
    sanitizeDbError('submitOneAttemptCourseQuiz', error);
  }
}

export async function deleteLessonRecord(courseId: string, lessonId: string) {
  try {
    await db
      .delete(lessons)
      .where(and(eq(lessons.id, lessonId), eq(lessons.courseId, courseId)));
    return { ok: true, lessonId };
  } catch (error) {
    sanitizeDbError('deleteLessonRecord', error);
  }
}

export async function togglePostLock(postId: string, locked: boolean) {
  try {
    await db
      .update(forumPosts)
      .set({ isLocked: locked, updatedAt: new Date() })
      .where(eq(forumPosts.id, postId));
    return { postId, locked };
  } catch (error) {
    sanitizeDbError('togglePostLock', error);
  }
}

export async function togglePostFlag(postId: string, flagged: boolean) {
  try {
    await db
      .update(forumPosts)
      .set({ isFlagged: flagged, updatedAt: new Date() })
      .where(eq(forumPosts.id, postId));
    return { postId, flagged };
  } catch (error) {
    sanitizeDbError('togglePostFlag', error);
  }
}

export async function deleteForumPostRecord(postId: string) {
  try {
    await db.delete(forumPosts).where(eq(forumPosts.id, postId));
    return { ok: true, postId };
  } catch (error) {
    sanitizeDbError('deleteForumPostRecord', error);
  }
}

export async function updateCourseGovernanceRecord(
  courseId: string,
  patch: { featured?: boolean; status?: CourseStatus },
) {
  try {
    await db
      .update(courses)
      .set({
        ...(typeof patch.featured === 'boolean' ? { featured: patch.featured } : {}),
        ...(patch.status ? { status: patch.status } : {}),
        updatedAt: new Date(),
      })
      .where(eq(courses.id, courseId));
    return { ok: true, courseId };
  } catch (error) {
    sanitizeDbError('updateCourseGovernanceRecord', error);
  }
}

export async function deleteCourseRecord(courseId: string) {
  try {
    await db.delete(courses).where(eq(courses.id, courseId));
    return { ok: true, courseId };
  } catch (error) {
    sanitizeDbError('deleteCourseRecord', error);
  }
}
