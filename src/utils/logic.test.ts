import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregatePresenceHeatmap,
  buildReplyTree,
  calculateCourseProgress,
  canAccessCourseForum,
  canTakeQuizOrEnroll,
  classifyFileMediaType,
  computeKaggleTier,
  computeVoteDelta,
  exportGradebookCsv,
  filterCourses,
  getCurrentDayAndTimeBlock,
  getIsoWeekKey,
  gradeQuizSubmission,
  slugify,
  sortAndFilterPosts,
  validateCourseInput,
  validatePostInput,
  validateUploadFile,
} from './logic';
import { Course, Enrollment, ForumPost, ForumReply, PresenceLog } from '../types/kagglearn';

test('slugify normalizes titles cleanly', () => {
  assert.equal(slugify('Python for Data Science & Pipelines!'), 'python-for-data-science-pipelines');
  assert.equal(slugify('  Distributed SQL 101  '), 'distributed-sql-101');
});

test('calculateCourseProgress computes unique completed percentage and status', () => {
  assert.deepEqual(calculateCourseProgress([], 4), { progressPercent: 0, status: 'active' });
  assert.deepEqual(calculateCourseProgress(['l1', 'l1', 'l2'], 4), {
    progressPercent: 50,
    status: 'active',
  });
  assert.deepEqual(calculateCourseProgress(['l1', 'l2', 'l3', 'l4'], 4), {
    progressPercent: 100,
    status: 'completed',
  });
});

test('filterCourses filters by level, enrollment status, and search query', () => {
  const courses: Course[] = [
    {
      id: 'c1',
      slug: 'python-ds',
      title: 'Python Data Pipelines',
      subtitle: 'Intro to Pandas',
      description: 'Learn pandas and numpy',
      level: 'Beginner',
      category: 'Data Science',
      thumbnailUrl: '',
      instructorId: 't1',
      instructorName: 'Dr. Claire',
      instructorTitle: 'Prof',
      estimatedHours: 8,
      lessonCount: 4,
      enrolledCount: 120,
      tags: ['python', 'pandas'],
      published: true,
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'c2',
      slug: 'dist-sql',
      title: 'Distributed SQL Internals',
      subtitle: 'Query planning',
      description: 'B-Trees and columnar engines',
      level: 'Advanced',
      category: 'Databases',
      thumbnailUrl: '',
      instructorId: 't2',
      instructorName: 'Prof. Tariq',
      instructorTitle: 'Prof',
      estimatedHours: 14,
      lessonCount: 4,
      enrolledCount: 80,
      tags: ['sql', 'duckdb'],
      published: true,
      createdAt: 2,
      updatedAt: 2,
    },
  ];

  const enrollments: Record<string, Enrollment> = {
    c1: {
      id: 'c1_u1',
      courseId: 'c1',
      userId: 'u1',
      completedLessonIds: ['l1'],
      progressPercent: 25,
      lastLessonId: 'l1',
      status: 'active',
      enrolledAt: 1,
      updatedAt: 1,
    },
  };

  assert.equal(
    filterCourses(courses, enrollments, { search: '', level: 'Beginner', enrollmentStatus: 'all' })
      .length,
    1
  );
  assert.equal(
    filterCourses(courses, enrollments, { search: 'duckdb', level: 'All', enrollmentStatus: 'all' })[0]
      .id,
    'c2'
  );
  assert.equal(
    filterCourses(courses, enrollments, { search: '', level: 'All', enrollmentStatus: 'enrolled' })[0]
      .id,
    'c1'
  );
  assert.equal(
    filterCourses(courses, enrollments, {
      search: '',
      level: 'All',
      enrollmentStatus: 'not_enrolled',
    })[0].id,
    'c2'
  );
});

test('sortAndFilterPosts keeps pinned posts first and supports top, new, and unanswered', () => {
  const posts: ForumPost[] = [
    {
      id: 'p1',
      courseId: 'c1',
      authorId: 'u1',
      authorName: 'Alice',
      authorRole: 'student',
      title: 'Unanswered question',
      body: 'How does vectorization work?',
      flair: 'Question',
      pinned: false,
      hasVerifiedAnswer: false,
      voteScore: 3,
      replyCount: 0,
      createdAt: 100,
      updatedAt: 100,
    },
    {
      id: 'p2',
      courseId: 'c1',
      authorId: 't1',
      authorName: 'Prof',
      authorRole: 'teacher',
      title: 'Course Syllabus',
      body: 'Welcome!',
      flair: 'Announcement',
      pinned: true,
      hasVerifiedAnswer: false,
      voteScore: 1,
      replyCount: 4,
      createdAt: 50,
      updatedAt: 50,
    },
    {
      id: 'p3',
      courseId: 'c1',
      authorId: 'u2',
      authorName: 'Bob',
      authorRole: 'student',
      title: 'Top resource',
      body: 'Cheat sheet link',
      flair: 'Resource',
      pinned: false,
      hasVerifiedAnswer: true,
      voteScore: 22,
      replyCount: 2,
      createdAt: 200,
      updatedAt: 200,
    },
  ];

  const topSorted = sortAndFilterPosts(posts, { flair: 'All', sort: 'top' });
  assert.deepEqual(
    topSorted.map((p) => p.id),
    ['p2', 'p3', 'p1']
  );

  const unanswered = sortAndFilterPosts(posts, { flair: 'All', sort: 'unanswered' });
  assert.deepEqual(
    unanswered.map((p) => p.id),
    ['p1']
  );
});

test('buildReplyTree nests child replies and prioritizes verified answers', () => {
  const replies: ForumReply[] = [
    {
      id: 'r1',
      courseId: 'c1',
      postId: 'p1',
      parentReplyId: '',
      authorId: 'u1',
      authorName: 'Student',
      authorRole: 'student',
      body: 'Normal answer',
      voteScore: 10,
      isVerifiedAnswer: false,
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'r2',
      courseId: 'c1',
      postId: 'p1',
      parentReplyId: '',
      authorId: 't1',
      authorName: 'Prof',
      authorRole: 'teacher',
      body: 'Verified answer',
      voteScore: 2,
      isVerifiedAnswer: true,
      createdAt: 2,
      updatedAt: 2,
    },
    {
      id: 'r3',
      courseId: 'c1',
      postId: 'p1',
      parentReplyId: 'r2',
      authorId: 'u2',
      authorName: 'Followup',
      authorRole: 'student',
      body: 'Thanks!',
      voteScore: 1,
      isVerifiedAnswer: false,
      createdAt: 3,
      updatedAt: 3,
    },
  ];

  const tree = buildReplyTree(replies);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].id, 'r2');
  assert.equal(tree[0].children.length, 1);
  assert.equal(tree[0].children[0].id, 'r3');
});

test('computeVoteDelta handles upvote, toggle off, and switch to downvote', () => {
  assert.deepEqual(computeVoteDelta(0, 1), { nextVote: 1, scoreDelta: 1 });
  assert.deepEqual(computeVoteDelta(1, 1), { nextVote: 0, scoreDelta: -1 });
  assert.deepEqual(computeVoteDelta(1, -1), { nextVote: -1, scoreDelta: -2 });
});

test('aggregatePresenceHeatmap computes grid intensities, peak slot, and filters accurately', () => {
  const logs: PresenceLog[] = [
    {
      id: 'l1',
      userId: 'u1',
      userName: 'Nadia',
      courseId: 'c1',
      courseTitle: 'Python',
      dayOfWeek: 'Tue',
      timeBlock: '16-20',
      weekKey: '2026-W50',
      minutes: 90,
      eventCount: 4,
      actionType: 'lesson_complete',
      createdAt: 1,
    },
    {
      id: 'l2',
      userId: 'u2',
      userName: 'Lucas',
      courseId: 'c2',
      courseTitle: 'SQL',
      dayOfWeek: 'Thu',
      timeBlock: '08-12',
      weekKey: '2026-W50',
      minutes: 30,
      eventCount: 1,
      actionType: 'lesson_view',
      createdAt: 2,
    },
  ];

  const all = aggregatePresenceHeatmap(logs);
  assert.equal(all.totalMinutes, 120);
  assert.equal(all.totalEvents, 5);
  assert.equal(all.peakCell?.day, 'Tue');
  assert.equal(all.peakCell?.timeBlock, '16-20');
  assert.equal(all.grid['16-20']['Tue'].intensity, 4);
  assert.equal(all.grid['08-12']['Thu'].intensity, 2);

  const onlyU2 = aggregatePresenceHeatmap(logs, { userId: 'u2' });
  assert.equal(onlyU2.totalMinutes, 30);
  assert.equal(onlyU2.peakCell?.day, 'Thu');
});

test('date helpers, file validation, and form validators behave strictly', () => {
  const sampleDate = new Date(2026, 11, 14, 14, 30); // Mon Dec 14 2026 14:30 local
  assert.deepEqual(getCurrentDayAndTimeBlock(sampleDate), {
    dayOfWeek: 'Mon',
    timeBlock: '12-16',
  });
  assert.match(getIsoWeekKey(sampleDate), /^\d{4}-W\d{2}$/);

  assert.equal(classifyFileMediaType('application/pdf', 'slides.pdf'), 'document');
  assert.equal(classifyFileMediaType('text/plain', 'pipeline.py'), 'code');
  assert.equal(validateUploadFile({ name: 'ok.pdf', size: 1024, type: 'application/pdf' }).valid, true);
  assert.equal(validateUploadFile({ name: 'huge.mp4', size: 40 * 1024 * 1024, type: 'video/mp4' }).valid, false);

  assert.equal(
    validateCourseInput({ title: 'ab', subtitle: 'short', description: 'too short', estimatedHours: 0 }).valid,
    false
  );
  assert.equal(validatePostInput({ title: 'Hi', body: 'ok' }).valid, false);
  assert.equal(validatePostInput({ title: 'Bug', body: 'Help' }).valid, true);
});

test('computeKaggleTier maps score brackets accurately', () => {
  assert.equal(computeKaggleTier(100), 'Grandmaster');
  assert.equal(computeKaggleTier(90), 'Grandmaster');
  assert.equal(computeKaggleTier(89), 'Master');
  assert.equal(computeKaggleTier(75), 'Master');
  assert.equal(computeKaggleTier(74), 'Expert');
  assert.equal(computeKaggleTier(60), 'Expert');
  assert.equal(computeKaggleTier(59), 'Contributor');
  assert.equal(computeKaggleTier(40), 'Contributor');
  assert.equal(computeKaggleTier(39), 'Novice');
  assert.equal(computeKaggleTier(0), 'Novice');
});

test('gradeQuizSubmission computes percentage and tier deterministically', () => {
  const questions = [
    { id: 'q1', correctIndex: 1 },
    { id: 'q2', correctIndex: 0 },
    { id: 'q3', correctIndex: 2 },
    { id: 'q4', correctIndex: 3 },
  ];
  assert.deepEqual(
    gradeQuizSubmission(questions, { q1: 1, q2: 0, q3: 2, q4: 3 }),
    { correctCount: 4, totalQuestions: 4, scorePercent: 100, tier: 'Grandmaster' }
  );
  assert.deepEqual(
    gradeQuizSubmission(questions, { q1: 1, q2: 0, q3: 2, q4: 0 }),
    { correctCount: 3, totalQuestions: 4, scorePercent: 75, tier: 'Master' }
  );
  assert.deepEqual(
    gradeQuizSubmission(questions, { q1: 1, q2: 9, q3: 9, q4: 9 }),
    { correctCount: 1, totalQuestions: 4, scorePercent: 25, tier: 'Novice' }
  );
});

test('strict role boundaries and course forum access gates enforce ownership and enrollment', () => {
  assert.equal(canTakeQuizOrEnroll('student'), true);
  assert.equal(canTakeQuizOrEnroll('teacher'), false);
  assert.equal(canTakeQuizOrEnroll('admin'), false);

  // Student: enrolled vs not enrolled
  assert.equal(
    canAccessCourseForum({
      role: 'student',
      userUid: 's1',
      courseId: 'c1',
      courseInstructorId: 't1',
      enrolledCourseIds: ['c1'],
    }),
    true
  );
  assert.equal(
    canAccessCourseForum({
      role: 'student',
      userUid: 's1',
      courseId: 'c2',
      courseInstructorId: 't1',
      enrolledCourseIds: ['c1'],
    }),
    false
  );

  // Teacher: creator vs non-creator
  assert.equal(
    canAccessCourseForum({
      role: 'teacher',
      userUid: 't1',
      courseId: 'c1',
      courseInstructorId: 't1',
      enrolledCourseIds: [],
    }),
    true
  );
  assert.equal(
    canAccessCourseForum({
      role: 'teacher',
      userUid: 't2',
      courseId: 'c1',
      courseInstructorId: 't1',
      enrolledCourseIds: [],
    }),
    false
  );

  // Admin: global access
  assert.equal(
    canAccessCourseForum({
      role: 'admin',
      userUid: 'a1',
      courseId: 'c1',
      courseInstructorId: 't1',
      enrolledCourseIds: [],
    }),
    true
  );
});

test('exportGradebookCsv formats and escapes CSV rows cleanly', () => {
  const csv = exportGradebookCsv([
    {
      studentName: 'Nadia, Benjelloun',
      studentEmail: 'nadia@pfel.edu',
      courseTitle: 'Python DS',
      progressPercent: 75,
      completedLessons: 3,
      totalLessons: 4,
      quizScorePercent: 95,
      quizTier: 'Grandmaster',
      lastActiveAt: Date.UTC(2026, 11, 14, 12, 0, 0),
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.match(lines[1], /^"Nadia, Benjelloun",nadia@pfel\.edu,Python DS,75,3\/4,95,Grandmaster,/);
});

