export type UserRole = 'student' | 'teacher' | 'admin';

export type UserStatus = 'active' | 'suspended';

export type CourseStatus = 'published' | 'draft' | 'archived';

export type KaggleTier = 'Grandmaster' | 'Master' | 'Expert' | 'Contributor' | 'Novice';

export type KnowledgeLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';

export type MediaType = 'markdown' | 'video' | 'audio' | 'document' | 'link' | 'quiz';

export type ForumFlair =
  | 'Question'
  | 'Resource'
  | 'Discussion'
  | 'TP / Assignment'
  | 'Announcement';

export type ForumSort = 'top' | 'new' | 'unanswered';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type TimeBlock = '00-04' | '04-08' | '08-12' | '12-16' | '16-20' | '20-24';

export type PresenceActionType =
  | 'lesson_view'
  | 'lesson_complete'
  | 'forum_post'
  | 'forum_reply'
  | 'study_session';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: UserRole;
  status?: UserStatus;
  bio: string;
  headline: string;
  department: string;
  onboardingCompleted?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface QuizSubmission {
  id: string;
  courseId: string;
  userId: string;
  answers: Record<string, number>;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  tier: KaggleTier;
  submittedAt: number;
}

export interface RosterEntry {
  enrollmentId: string;
  courseId: string;
  courseTitle: string;
  userId: string;
  studentName: string;
  studentEmail?: string;
  studentHeadline: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  status: 'active' | 'completed';
  quizScorePercent: number | null;
  quizTier: KaggleTier | null;
  quizSubmittedAt: number | null;
  lastActiveAt: number;
  updatedAt: number;
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  status?: UserStatus;
  bio: string;
  headline: string;
  department: string;
  createdAt: number;
  updatedAt: number;
}

export interface LessonAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageUrl: string;
  mediaType: 'document' | 'image' | 'audio' | 'video' | 'code' | 'other';
  uploadedAt?: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  objectives?: string[];
  level: KnowledgeLevel;
  category: string;
  thumbnailUrl: string;
  instructorId: string;
  instructorName: string;
  instructorTitle: string;
  estimatedHours: number;
  lessonCount: number;
  enrolledCount: number;
  tags: string[];
  published: boolean;
  status?: CourseStatus;
  featured?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Lesson {
  id: string;
  courseId: string;
  order: number;
  title: string;
  summary: string;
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
  authorId: string;
  createdAt: number;
  updatedAt: number;
}

export interface ForumPost {
  id: string;
  courseId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  title: string;
  body: string;
  flair: ForumFlair;
  pinned: boolean;
  locked?: boolean;
  flagged?: boolean;
  hasVerifiedAnswer: boolean;
  voteScore: number;
  replyCount: number;
  attachmentName?: string;
  attachmentUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ForumReply {
  id: string;
  courseId: string;
  postId: string;
  parentReplyId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  voteScore: number;
  isVerifiedAnswer: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ReplyTreeNode extends ForumReply {
  children: ReplyTreeNode[];
}

export interface Enrollment {
  id: string;
  courseId: string;
  userId: string;
  completedLessonIds: string[];
  progressPercent: number;
  lastLessonId: string;
  status: 'active' | 'completed';
  enrolledAt: number;
  updatedAt: number;
}

export interface PresenceLog {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  dayOfWeek: DayOfWeek;
  timeBlock: TimeBlock;
  weekKey: string;
  minutes: number;
  eventCount: number;
  actionType: PresenceActionType;
  createdAt: number;
}

export interface HeatmapCell {
  day: DayOfWeek;
  timeBlock: TimeBlock;
  minutes: number;
  events: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface HeatmapSummary {
  cells: HeatmapCell[];
  grid: Record<TimeBlock, Record<DayOfWeek, HeatmapCell>>;
  totalMinutes: number;
  totalEvents: number;
  maxMinutes: number;
  peakCell: HeatmapCell | null;
  topDay: { day: DayOfWeek; minutes: number } | null;
}

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const TIME_BLOCKS: { id: TimeBlock; label: string; shortLabel: string }[] = [
  { id: '00-04', label: '00:00 – 04:00', shortLabel: '00–04' },
  { id: '04-08', label: '04:00 – 08:00', shortLabel: '04–08' },
  { id: '08-12', label: '08:00 – 12:00', shortLabel: '08–12' },
  { id: '12-16', label: '12:00 – 16:00', shortLabel: '12–16' },
  { id: '16-20', label: '16:00 – 20:00', shortLabel: '16–20' },
  { id: '20-24', label: '20:00 – 24:00', shortLabel: '20–24' },
];

export const KNOWLEDGE_LEVELS: KnowledgeLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'All Levels',
];

export const FORUM_FLAIRS: ForumFlair[] = [
  'Question',
  'Resource',
  'Discussion',
  'TP / Assignment',
  'Announcement',
];
