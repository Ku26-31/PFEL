import {
  Course,
  DAYS_OF_WEEK,
  DayOfWeek,
  Enrollment,
  ForumFlair,
  ForumPost,
  ForumReply,
  ForumSort,
  HeatmapCell,
  HeatmapSummary,
  KnowledgeLevel,
  LessonAttachment,
  PresenceLog,
  ReplyTreeNode,
  TIME_BLOCKS,
  TimeBlock,
} from '../types/kagglearn';

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SLUG_MAX: 120,
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  DISPLAY_NAME_MAX: 100,
  BIO_MAX: 600,
  HEADLINE_MAX: 160,
  DEPARTMENT_MAX: 120,
  COURSE_TITLE_MAX: 160,
  COURSE_SUBTITLE_MAX: 280,
  COURSE_DESC_MAX: 2000,
  COURSE_TAGS_MAX: 8,
  LESSON_TITLE_MAX: 160,
  LESSON_SUMMARY_MAX: 500,
  LESSON_MARKDOWN_MAX: 20000,
  LESSON_CODE_MAX: 8000,
  LESSON_ATTACHMENTS_MAX: 12,
  POST_TITLE_MAX: 200,
  POST_BODY_MAX: 8000,
  REPLY_BODY_MAX: 4000,
  MAX_UPLOAD_BYTES: 25 * 1024 * 1024, // 25 MB
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, BLUEPRINT_LIMITS.SLUG_MAX);
}

export function sanitizeId(input: string, fallbackPrefix = 'item'): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, BLUEPRINT_LIMITS.ID_MAX);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function calculateCourseProgress(
  completedLessonIds: string[],
  totalLessons: number
): { progressPercent: number; status: 'active' | 'completed' } {
  if (totalLessons <= 0) {
    return { progressPercent: 0, status: 'active' };
  }
  const uniqueCount = new Set(completedLessonIds).size;
  const pct = Math.min(100, Math.round((uniqueCount / totalLessons) * 100));
  return {
    progressPercent: pct,
    status: pct >= 100 ? 'completed' : 'active',
  };
}

export interface CourseFilterOptions {
  search: string;
  level: KnowledgeLevel | 'All';
  enrollmentStatus: 'all' | 'enrolled' | 'not_enrolled' | 'completed';
}

export function filterCourses(
  courses: Course[],
  enrollmentsByCourseId: Record<string, Enrollment | undefined>,
  options: CourseFilterOptions
): Course[] {
  const q = options.search.trim().toLowerCase();

  return courses.filter((course) => {
    if (options.level !== 'All' && course.level !== options.level) {
      return false;
    }

    const enrollment = enrollmentsByCourseId[course.id];
    if (options.enrollmentStatus === 'enrolled' && !enrollment) {
      return false;
    }
    if (options.enrollmentStatus === 'not_enrolled' && enrollment) {
      return false;
    }
    if (options.enrollmentStatus === 'completed' && enrollment?.status !== 'completed') {
      return false;
    }

    if (q.length > 0) {
      const haystack = [
        course.title,
        course.subtitle,
        course.description,
        course.category,
        course.instructorName,
        course.slug,
        ...course.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }

    return true;
  });
}

export interface ForumFilterOptions {
  flair: ForumFlair | 'All';
  sort: ForumSort;
  search?: string;
}

export function sortAndFilterPosts(
  posts: ForumPost[],
  options: ForumFilterOptions
): ForumPost[] {
  const q = (options.search || '').trim().toLowerCase();

  const filtered = posts.filter((post) => {
    if (options.flair !== 'All' && post.flair !== options.flair) {
      return false;
    }
    if (options.sort === 'unanswered' && (post.hasVerifiedAnswer || post.replyCount > 0)) {
      return false;
    }
    if (q.length > 0) {
      const text = `${post.title} ${post.body} ${post.authorName} ${post.flair}`.toLowerCase();
      if (!text.includes(q)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    // Pinned posts always stay on top
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    if (options.sort === 'top') {
      if (b.voteScore !== a.voteScore) return b.voteScore - a.voteScore;
      return b.createdAt - a.createdAt;
    }
    // 'new' or 'unanswered' sort newest first
    return b.createdAt - a.createdAt;
  });
}

export function buildReplyTree(replies: ForumReply[]): ReplyTreeNode[] {
  const map = new Map<string, ReplyTreeNode>();
  const roots: ReplyTreeNode[] = [];

  for (const r of replies) {
    map.set(r.id, { ...r, children: [] });
  }

  for (const r of replies) {
    const node = map.get(r.id)!;
    if (r.parentReplyId && map.has(r.parentReplyId)) {
      map.get(r.parentReplyId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: ReplyTreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.isVerifiedAnswer !== b.isVerifiedAnswer) {
        return a.isVerifiedAnswer ? -1 : 1;
      }
      if (b.voteScore !== a.voteScore) return b.voteScore - a.voteScore;
      return a.createdAt - b.createdAt;
    });
    for (const n of nodes) {
      sortNodes(n.children);
    }
  };

  sortNodes(roots);
  return roots;
}

export function computeVoteDelta(
  currentVote: -1 | 0 | 1,
  clickedVote: -1 | 1
): { nextVote: -1 | 0 | 1; scoreDelta: number } {
  if (currentVote === clickedVote) {
    return { nextVote: 0, scoreDelta: -clickedVote };
  }
  return { nextVote: clickedVote, scoreDelta: clickedVote - currentVote };
}

export function getCurrentDayAndTimeBlock(date: Date = new Date()): {
  dayOfWeek: DayOfWeek;
  timeBlock: TimeBlock;
} {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const dayMap: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayOfWeek = dayMap[jsDay];

  const hour = date.getHours();
  let timeBlock: TimeBlock = '08-12';
  if (hour < 4) timeBlock = '00-04';
  else if (hour < 8) timeBlock = '04-08';
  else if (hour < 12) timeBlock = '08-12';
  else if (hour < 16) timeBlock = '12-16';
  else if (hour < 20) timeBlock = '16-20';
  else timeBlock = '20-24';

  return { dayOfWeek, timeBlock };
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export interface HeatmapFilterOptions {
  courseId?: string; // 'all' or specific courseId
  weekKey?: string; // 'all' or specific weekKey
  userId?: string; // 'all' (cohort) or specific userId
}

export function aggregatePresenceHeatmap(
  logs: PresenceLog[],
  filters: HeatmapFilterOptions = {}
): HeatmapSummary {
  const filtered = logs.filter((log) => {
    if (filters.courseId && filters.courseId !== 'all' && log.courseId !== filters.courseId) {
      return false;
    }
    if (filters.weekKey && filters.weekKey !== 'all' && log.weekKey !== filters.weekKey) {
      return false;
    }
    if (filters.userId && filters.userId !== 'all' && log.userId !== filters.userId) {
      return false;
    }
    return true;
  });

  const grid = {} as Record<TimeBlock, Record<DayOfWeek, HeatmapCell>>;
  const dayTotals: Record<DayOfWeek, number> = {
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
    Sat: 0,
    Sun: 0,
  };

  for (const tb of TIME_BLOCKS) {
    grid[tb.id] = {} as Record<DayOfWeek, HeatmapCell>;
    for (const day of DAYS_OF_WEEK) {
      grid[tb.id][day] = {
        day,
        timeBlock: tb.id,
        minutes: 0,
        events: 0,
        intensity: 0,
      };
    }
  }

  let totalMinutes = 0;
  let totalEvents = 0;

  for (const log of filtered) {
    const cell = grid[log.timeBlock]?.[log.dayOfWeek];
    if (cell) {
      cell.minutes += log.minutes;
      cell.events += log.eventCount;
      totalMinutes += log.minutes;
      totalEvents += log.eventCount;
      dayTotals[log.dayOfWeek] += log.minutes;
    }
  }

  let maxMinutes = 0;
  let peakCell: HeatmapCell | null = null;
  const cells: HeatmapCell[] = [];

  for (const tb of TIME_BLOCKS) {
    for (const day of DAYS_OF_WEEK) {
      const cell = grid[tb.id][day];
      if (cell.minutes > maxMinutes) {
        maxMinutes = cell.minutes;
        peakCell = cell;
      }
      cells.push(cell);
    }
  }

  for (const cell of cells) {
    if (cell.minutes === 0 || maxMinutes === 0) {
      cell.intensity = 0;
    } else {
      const ratio = cell.minutes / maxMinutes;
      if (ratio <= 0.25) cell.intensity = 1;
      else if (ratio <= 0.5) cell.intensity = 2;
      else if (ratio <= 0.78) cell.intensity = 3;
      else cell.intensity = 4;
    }
  }

  let topDay: { day: DayOfWeek; minutes: number } | null = null;
  for (const day of DAYS_OF_WEEK) {
    if (dayTotals[day] > 0 && (!topDay || dayTotals[day] > topDay.minutes)) {
      topDay = { day, minutes: dayTotals[day] };
    }
  }

  return {
    cells,
    grid,
    totalMinutes,
    totalEvents,
    maxMinutes,
    peakCell: maxMinutes > 0 ? peakCell : null,
    topDay,
  };
}

export function classifyFileMediaType(
  mimeType: string,
  fileName: string
): LessonAttachment['mediaType'] {
  const mime = mimeType.toLowerCase();
  const ext = fileName.split('.').pop()?.toLowerCase() || '';

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
    return 'image';
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) {
    return 'audio';
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) {
    return 'video';
  }
  if (
    mime === 'application/pdf' ||
    mime.includes('presentation') ||
    mime.includes('powerpoint') ||
    mime.includes('wordprocessing') ||
    ['pdf', 'ppt', 'pptx', 'doc', 'docx', 'csv', 'xlsx'].includes(ext)
  ) {
    return 'document';
  }
  if (
    ['py', 'ts', 'tsx', 'js', 'jsx', 'sql', 'ipynb', 'json', 'md', 'txt', 'html', 'css', 'r'].includes(
      ext
    ) ||
    mime.startsWith('text/')
  ) {
    return 'code';
  }
  return 'other';
}

export function validateUploadFile(file: {
  name: string;
  size: number;
  type: string;
}): { valid: boolean; error?: string } {
  if (!file.name || file.name.trim().length === 0) {
    return { valid: false, error: 'File must have a valid filename.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: `"${file.name}" is empty (0 bytes).` };
  }
  if (file.size > BLUEPRINT_LIMITS.MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" exceeds the 25 MB upload limit (${formatFileSize(file.size)}).`,
    };
  }
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function validateCourseInput(input: {
  title: string;
  subtitle: string;
  description: string;
  estimatedHours: number;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Course title must be at least 3 characters.';
  } else if (input.title.trim().length > BLUEPRINT_LIMITS.COURSE_TITLE_MAX) {
    errors.title = `Title must be under ${BLUEPRINT_LIMITS.COURSE_TITLE_MAX} characters.`;
  }
  if (input.subtitle.trim().length < 5) {
    errors.subtitle = 'Please provide a brief subtitle (at least 5 characters).';
  }
  if (input.description.trim().length < 15) {
    errors.description = 'Description must be at least 15 characters.';
  }
  if (Number.isNaN(input.estimatedHours) || input.estimatedHours <= 0 || input.estimatedHours > 500) {
    errors.estimatedHours = 'Estimated hours must be between 1 and 500.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validatePostInput(input: {
  title: string;
  body: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Post title must be at least 3 characters.';
  } else if (input.title.trim().length > BLUEPRINT_LIMITS.POST_TITLE_MAX) {
    errors.title = `Post title cannot exceed ${BLUEPRINT_LIMITS.POST_TITLE_MAX} characters.`;
  }
  if (input.body.trim().length < 4) {
    errors.body = 'Post body must be at least 4 characters.';
  } else if (input.body.trim().length > BLUEPRINT_LIMITS.POST_BODY_MAX) {
    errors.body = `Post body cannot exceed ${BLUEPRINT_LIMITS.POST_BODY_MAX} characters.`;
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function getCurrentWeekKey(date: Date = new Date()): string {
  return getIsoWeekKey(date);
}

export function getDayOfWeekFromDate(date: Date = new Date()): DayOfWeek {
  return getCurrentDayAndTimeBlock(date).dayOfWeek;
}

export function getTimeBlockFromDate(date: Date = new Date()): TimeBlock {
  return getCurrentDayAndTimeBlock(date).timeBlock;
}

export function getAvailableWeeks(logs: PresenceLog[]): string[] {
  const set = new Set<string>();
  for (const log of logs) {
    if (log.weekKey) set.add(log.weekKey);
  }
  return Array.from(set).sort().reverse();
}

export function inferAttachmentMediaType(
  mimeType: string,
  fileName: string
): LessonAttachment['mediaType'] {
  return classifyFileMediaType(mimeType, fileName);
}

export function validatePostForm(input: {
  title: string;
  body: string;
}): { valid: boolean; error?: string } {
  const res = validatePostInput(input);
  if (res.valid) return { valid: true };
  return { valid: false, error: res.errors.title || res.errors.body };
}

export function computeKaggleTier(
  scorePercent: number,
): 'Grandmaster' | 'Master' | 'Expert' | 'Contributor' | 'Novice' {
  const pct = Math.max(0, Math.min(100, Math.round(scorePercent)));
  if (pct >= 90) return 'Grandmaster';
  if (pct >= 75) return 'Master';
  if (pct >= 60) return 'Expert';
  if (pct >= 40) return 'Contributor';
  return 'Novice';
}

export function gradeQuizSubmission(
  questions: { id: string; correctIndex: number }[],
  answers: Record<string, number>,
): {
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  tier: 'Grandmaster' | 'Master' | 'Expert' | 'Contributor' | 'Novice';
} {
  const totalQuestions = questions.length;
  if (totalQuestions <= 0) {
    return { correctCount: 0, totalQuestions: 0, scorePercent: 0, tier: 'Novice' };
  }
  let correctCount = 0;
  for (const q of questions) {
    if (answers[q.id] === q.correctIndex) {
      correctCount += 1;
    }
  }
  const scorePercent = Math.round((correctCount / totalQuestions) * 100);
  return {
    correctCount,
    totalQuestions,
    scorePercent,
    tier: computeKaggleTier(scorePercent),
  };
}

export function canTakeQuizOrEnroll(role: 'student' | 'teacher' | 'admin'): boolean {
  return role === 'student';
}

export function canAccessCourseForum(params: {
  role: 'student' | 'teacher' | 'admin';
  userUid: string;
  courseId: string;
  courseInstructorId: string;
  enrolledCourseIds: Iterable<string>;
}): boolean {
  if (params.role === 'admin') return true;
  if (params.role === 'teacher') {
    return params.courseInstructorId === params.userUid;
  }
  for (const id of params.enrolledCourseIds) {
    if (id === params.courseId) return true;
  }
  return false;
}

export function exportGradebookCsv(
  rows: {
    studentName: string;
    studentEmail?: string;
    courseTitle: string;
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
    quizScorePercent: number | null;
    quizTier: string | null;
    lastActiveAt: number;
  }[],
): string {
  const escape = (val: string | number | null | undefined) => {
    const str = val == null ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Student',
    'Email',
    'Course',
    'Completion %',
    'Lessons Completed',
    'Quiz Score %',
    'Kaggle Tier',
    'Last Active (ISO)',
  ];

  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(
      [
        escape(r.studentName),
        escape(r.studentEmail || ''),
        escape(r.courseTitle),
        escape(r.progressPercent),
        escape(`${r.completedLessons}/${r.totalLessons}`),
        escape(r.quizScorePercent != null ? r.quizScorePercent : 'Not taken'),
        escape(r.quizTier || 'Unranked'),
        escape(new Date(r.lastActiveAt).toISOString()),
      ].join(','),
    );
  }
  return lines.join('\n');
}


