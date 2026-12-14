import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Download,
  Edit3,
  Lock,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { Course, KaggleTier, Lesson } from '../types/kagglearn';
import { exportGradebookCsv, formatRelativeTime } from '../utils/logic';
import { AnimatedNumber, KaggleTierBadge } from './KaggleTierBadge';
import { CourseThumbnail } from './CourseThumbnail';
import { PresenceHeatmapView } from './PresenceHeatmapView';
import { LessonEditorModal } from './LessonEditorModal';

export type TeacherStudioTab = 'overview' | 'courses' | 'gradebook' | 'presence' | 'triage';

interface TeacherStudioViewProps {
  activeTab: TeacherStudioTab;
  onChangeTab: (tab: TeacherStudioTab) => void;
  onOpenCourse: (
    courseId: string,
    tab?: 'overview' | 'lesson' | 'quiz' | 'forum' | 'activity',
    lessonId?: string,
  ) => void;
  onCreateCourse: () => void;
  onEditCourse: (course: Course) => void;
}

const STUDIO_TABS: { id: TeacherStudioTab; label: string }[] = [
  { id: 'overview', label: 'My Courses' },
  { id: 'courses', label: 'Course & Lesson Builder' },
  { id: 'gradebook', label: 'Gradebook & Roster' },
  { id: 'presence', label: 'Presence Inspector' },
  { id: 'triage', label: 'Q&A Triage' },
];

export function TeacherStudioView({
  activeTab,
  onChangeTab,
  onOpenCourse,
  onCreateCourse,
  onEditCourse,
}: TeacherStudioViewProps) {
  const {
    currentUser,
    courses,
    lessonsByCourse,
    roster,
    posts,
    quizSubmissions,
    presenceLogs,
    authorBadges,
    deleteLesson,
    togglePinPost,
    toggleLockPost,
    deleteForumPost,
    showToast,
  } = usePlatform();

  const ownedCourses = useMemo(
    () => courses.filter((c) => c.instructorId === currentUser.uid),
    [courses, currentUser.uid],
  );

  const ownedCourseIds = useMemo(
    () => new Set(ownedCourses.map((c) => c.id)),
    [ownedCourses],
  );

  const ownedRoster = useMemo(
    () => roster.filter((r) => ownedCourseIds.has(r.courseId)),
    [roster, ownedCourseIds],
  );

  const ownedPosts = useMemo(
    () => posts.filter((p) => ownedCourseIds.has(p.courseId)),
    [posts, ownedCourseIds],
  );

  const ownedSubmissions = useMemo(
    () => quizSubmissions.filter((s) => ownedCourseIds.has(s.courseId)),
    [quizSubmissions, ownedCourseIds],
  );

  const [builderCourseId, setBuilderCourseId] = useState<string>(ownedCourses[0]?.id || '');
  const [editingLesson, setEditingLesson] = useState<Lesson | null | undefined>(undefined);
  const [deletingLessonId, setDeletingLessonId] = useState<string | null>(null);

  // Gradebook filters
  const [gbCourseFilter, setGbCourseFilter] = useState<string>('all');
  const [gbTierFilter, setGbTierFilter] = useState<'all' | 'Unranked' | KaggleTier>('all');
  const [gbSearch, setGbSearch] = useState('');

  // Triage filters
  const [triageFilter, setTriageFilter] = useState<'unanswered' | 'all' | 'pinned' | 'locked'>(
    'unanswered',
  );

  const selectedBuilderCourse =
    ownedCourses.find((c) => c.id === builderCourseId) || ownedCourses[0] || null;
  const builderLessons = useMemo(
    () =>
      selectedBuilderCourse
        ? [...(lessonsByCourse[selectedBuilderCourse.id] || [])].sort((a, b) => a.order - b.order)
        : [],
    [lessonsByCourse, selectedBuilderCourse],
  );

  const unansweredCount = useMemo(
    () =>
      ownedPosts.filter(
        (p) => !p.hasVerifiedAnswer && (p.flair === 'Question' || p.flair === 'TP / Assignment'),
      ).length,
    [ownedPosts],
  );

  const uniqueStudentsCount = useMemo(
    () => new Set(ownedRoster.map((r) => r.userId)).size,
    [ownedRoster],
  );

  const avgQuizGrade = useMemo(() => {
    if (ownedSubmissions.length === 0) return null;
    return Math.round(
      ownedSubmissions.reduce((sum, s) => sum + s.scorePercent, 0) / ownedSubmissions.length,
    );
  }, [ownedSubmissions]);

  const cohortMinutes = useMemo(
    () =>
      presenceLogs
        .filter((l) => ownedCourseIds.has(l.courseId))
        .reduce((sum, l) => sum + l.minutes, 0),
    [presenceLogs, ownedCourseIds],
  );

  const filteredGradebook = useMemo(() => {
    const q = gbSearch.trim().toLowerCase();
    return ownedRoster.filter((row) => {
      if (gbCourseFilter !== 'all' && row.courseId !== gbCourseFilter) return false;
      if (gbTierFilter === 'Unranked' && row.quizTier !== null) return false;
      if (gbTierFilter !== 'all' && gbTierFilter !== 'Unranked' && row.quizTier !== gbTierFilter) {
        return false;
      }
      if (q) {
        const text = `${row.studentName} ${row.studentEmail || ''} ${row.courseTitle}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [ownedRoster, gbCourseFilter, gbTierFilter, gbSearch]);

  const handleExportCsv = () => {
    const csv = exportGradebookCsv(filteredGradebook);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ah-academy-gradebook-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredGradebook.length} gradebook rows to CSV.`, 'success');
  };

  const inactiveStudents = useMemo(() => {
    const minutesByStudent = new Map<string, { name: string; minutes: number; lastActive: number; courses: number }>();
    for (const r of ownedRoster) {
      const existing = minutesByStudent.get(r.userId);
      if (existing) {
        existing.courses += 1;
        existing.lastActive = Math.max(existing.lastActive, r.lastActiveAt);
      } else {
        minutesByStudent.set(r.userId, {
          name: r.studentName,
          minutes: 0,
          lastActive: r.lastActiveAt,
          courses: 1,
        });
      }
    }
    for (const log of presenceLogs) {
      if (!ownedCourseIds.has(log.courseId)) continue;
      const entry = minutesByStudent.get(log.userId);
      if (entry) entry.minutes += log.minutes;
    }
    return Array.from(minutesByStudent.entries())
      .map(([uid, info]) => ({ uid, ...info }))
      .sort((a, b) => a.minutes - b.minutes);
  }, [ownedRoster, presenceLogs, ownedCourseIds]);

  const triagePosts = useMemo(() => {
    return ownedPosts.filter((p) => {
      if (triageFilter === 'unanswered') {
        return !p.hasVerifiedAnswer && (p.flair === 'Question' || p.flair === 'TP / Assignment');
      }
      if (triageFilter === 'pinned') return p.pinned;
      if (triageFilter === 'locked') return Boolean(p.locked);
      return true;
    });
  }, [ownedPosts, triageFilter]);

  const courseById = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Studio Header */}
      <div className="border-b border-[#E5E3DC] pb-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold text-[#171715]">
              Instructor Studio — {currentUser.displayName}
            </h1>
            <p className="text-xs text-[#62605B] tabular-nums">
              Dedicated faculty workspace · {ownedCourses.length} authored courses ·{' '}
              {uniqueStudentsCount} enrolled learners · {cohortMinutes} cohort study minutes
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateCourse}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] transition-all rounded-md whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Course</span>
          </button>
        </div>

        {/* Animated Studio Tabs */}
        <div className="flex items-center gap-5 overflow-x-auto text-xs font-medium -mb-4">
          {STUDIO_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`relative pb-3 whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-[#222222]' : 'text-[#6B7280] hover:text-[#222222]'
                }`}
              >
                <span>
                  {tab.label}
                  {tab.id === 'triage' && unansweredCount > 0 ? ` (${unansweredCount})` : ''}
                </span>
                {active && (
                  <motion.span
                    layoutId="teacher-studio-tab-underline"
                    className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#165B3C]"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MY COURSES OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <section className="grid grid-cols-2 sm:grid-cols-4 border border-[#E5E7EB] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB] bg-[#FFFFFF]">
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">My Authored Courses</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={ownedCourses.length} />
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Enrolled Students</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={uniqueStudentsCount} />
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Avg Quiz Grade</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5 tabular-nums">
                {avgQuizGrade != null ? <AnimatedNumber value={avgQuizGrade} suffix="%" /> : '—'}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Unanswered Questions</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={unansweredCount} />
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#222222]">My Courses (Instructor)</h2>
              <button
                type="button"
                onClick={() => onChangeTab('courses')}
                className="text-xs font-medium text-[#165B3C] hover:text-[#222222] cursor-pointer"
              >
                Open Lesson Builder →
              </button>
            </div>

            {ownedCourses.length === 0 ? (
              <div className="border border-[#E5E7EB] rounded-md bg-[#F7F7F7] p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#222222]">
                  You have not created any courses yet.
                </p>
                <p className="text-xs text-[#6B7280]">
                  Create your first course to publish lessons, upload files, and moderate your
                  dedicated course forum.
                </p>
              </div>
            ) : (
              <div className="border border-[#E5E7EB] rounded-md overflow-x-auto bg-[#FFFFFF]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F7F7F7] border-b border-[#E5E7EB] text-[#6B7280]">
                      <th className="py-2.5 px-4 font-medium">Course</th>
                      <th className="py-2.5 px-4 font-medium">Level</th>
                      <th className="py-2.5 px-4 font-medium">Lessons</th>
                      <th className="py-2.5 px-4 font-medium">Enrolled</th>
                      <th className="py-2.5 px-4 font-medium">Avg Quiz</th>
                      <th className="py-2.5 px-4 font-medium">Open Q&A</th>
                      <th className="py-2.5 px-4 font-medium text-right">Instructor Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {ownedCourses.map((course) => {
                      const cSubs = ownedSubmissions.filter((s) => s.courseId === course.id);
                      const cAvg =
                        cSubs.length > 0
                          ? Math.round(
                              cSubs.reduce((sum, s) => sum + s.scorePercent, 0) / cSubs.length,
                            )
                          : null;
                      const cUnanswered = ownedPosts.filter(
                        (p) =>
                          p.courseId === course.id &&
                          !p.hasVerifiedAnswer &&
                          (p.flair === 'Question' || p.flair === 'TP / Assignment'),
                      ).length;

                      return (
                        <tr key={course.id} className="hover:bg-[#F7F7F7]/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <CourseThumbnail
                                courseId={course.id}
                                title={course.title}
                                thumbnailUrl={course.thumbnailUrl}
                                className="w-12 h-9 rounded border border-[#E5E3DC] shrink-0"
                                interactive={false}
                              />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenCourse(course.id, 'overview')}
                                  className="font-semibold text-[#171715] hover:text-[#165B3C] text-left cursor-pointer"
                                >
                                  {course.title}
                                </button>
                                <p className="text-[#62605B] mt-0.5">c/{course.slug}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#222222]">{course.level}</td>
                          <td className="py-3 px-4 tabular-nums text-[#222222]">
                            {lessonsByCourse[course.id]?.length ?? course.lessonCount}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-[#222222]">
                            {course.enrolledCount}
                          </td>
                          <td className="py-3 px-4 tabular-nums font-mono text-[#222222]">
                            {cAvg != null ? `${cAvg}%` : '—'}
                          </td>
                          <td className="py-3 px-4 tabular-nums">
                            {cUnanswered > 0 ? (
                              <span className="text-amber-700 font-medium">{cUnanswered} open</span>
                            ) : (
                              <span className="text-emerald-700">All clear</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => onEditCourse(course)}
                              className="px-2.5 py-1 border border-[#E5E7EB] rounded-md text-[#222222] hover:bg-[#F7F7F7] active:scale-[0.98] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenCourse(course.id, 'forum')}
                              className="px-2.5 py-1 border border-[#E5E7EB] rounded-md text-[#165B3C] hover:bg-[#F7F7F7] active:scale-[0.98] cursor-pointer"
                            >
                              Forum
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenCourse(course.id, 'overview')}
                              className="px-2.5 py-1 bg-[#222222] text-[#FFFFFF] rounded-md hover:bg-[#333333] active:scale-[0.98] cursor-pointer"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Compact Recent Gradebook + Unanswered Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#222222]">Recent Student Performance</h2>
                <button
                  type="button"
                  onClick={() => onChangeTab('gradebook')}
                  className="text-xs text-[#165B3C] hover:text-[#222222] cursor-pointer"
                >
                  Full gradebook →
                </button>
              </div>
              <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB] bg-[#FFFFFF]">
                {ownedRoster.length === 0 ? (
                  <p className="p-4 text-xs text-[#6B7280]">No enrolled students yet.</p>
                ) : (
                  ownedRoster.slice(0, 5).map((row) => (
                    <div
                      key={row.enrollmentId}
                      className="p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#222222] truncate">
                          {row.studentName}
                        </p>
                        <p className="text-xs text-[#6B7280] truncate">{row.courseTitle}</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-xs text-[#6B7280] tabular-nums">
                          {row.progressPercent}%
                        </span>
                        {row.quizTier ? (
                          <KaggleTierBadge
                            tier={row.quizTier}
                            scorePercent={row.quizScorePercent}
                            size="xs"
                          />
                        ) : (
                          <span className="text-[11px] text-[#6B7280]">Quiz pending</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#222222]">Q&A Needing Instructor Verification</h2>
                <button
                  type="button"
                  onClick={() => onChangeTab('triage')}
                  className="text-xs text-[#165B3C] hover:text-[#222222] cursor-pointer"
                >
                  Open triage →
                </button>
              </div>
              <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB] bg-[#FFFFFF]">
                {ownedPosts.filter(
                  (p) => !p.hasVerifiedAnswer && (p.flair === 'Question' || p.flair === 'TP / Assignment'),
                ).length === 0 ? (
                  <p className="p-4 text-xs text-[#6B7280]">
                    All student questions in your courses have verified answers.
                  </p>
                ) : (
                  ownedPosts
                    .filter(
                      (p) =>
                        !p.hasVerifiedAnswer &&
                        (p.flair === 'Question' || p.flair === 'TP / Assignment'),
                    )
                    .slice(0, 5)
                    .map((post) => {
                      const c = courseById.get(post.courseId);
                      return (
                        <div
                          key={post.id}
                          className="p-3.5 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-semibold text-[#222222] truncate">
                              {post.title}
                            </p>
                            <p className="text-xs text-[#6B7280] tabular-nums">
                              {c ? `c/${c.slug}` : post.courseId} · {post.authorName} ·{' '}
                              {post.replyCount} replies
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenCourse(post.courseId, 'forum')}
                            className="px-2.5 py-1 text-xs font-medium text-[#222222] border border-[#E5E7EB] hover:bg-[#F7F7F7] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Verify
                          </button>
                        </div>
                      );
                    })
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: COURSE & LESSON BUILDER */}
      {activeTab === 'courses' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F7F7F7] border border-[#E5E7EB] rounded-md p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="builder-course-select" className="text-xs font-semibold text-[#222222]">
                Managing Course:
              </label>
              <select
                id="builder-course-select"
                value={selectedBuilderCourse?.id || ''}
                onChange={(e) => setBuilderCourseId(e.target.value)}
                className="px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222]"
              >
                {ownedCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.level})
                  </option>
                ))}
              </select>
            </div>

            {selectedBuilderCourse && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEditCourse(selectedBuilderCourse)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] rounded-md cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Course Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLesson(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Lesson / Upload</span>
                </button>
              </div>
            )}
          </div>

          {selectedBuilderCourse ? (
            <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB] bg-[#FFFFFF]">
              {builderLessons.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6B7280]">
                  No lessons in {selectedBuilderCourse.title} yet. Click “Add Lesson / Upload” to
                  create your first module.
                </div>
              ) : (
                builderLessons.map((lesson, idx) => (
                  <div
                    key={lesson.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F7F7F7]/60 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#F7F7F7] border border-[#E5E7EB] text-[11px] font-medium text-[#6B7280] flex items-center justify-center tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <p className="text-sm font-semibold text-[#222222] truncate">
                          {lesson.title}
                        </p>
                      </div>
                      <p className="text-xs text-[#6B7280] pl-7">{lesson.summary}</p>
                      <p className="text-xs text-[#6B7280] tabular-nums pl-7">
                        {lesson.durationMinutes} min · {lesson.mediaType} ·{' '}
                        {lesson.attachments.length} files · {lesson.quiz.length} practice checks
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCourse(selectedBuilderCourse.id, 'lesson', lesson.id)
                        }
                        className="px-2.5 py-1 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] rounded-md cursor-pointer"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingLesson(lesson)}
                        className="px-2.5 py-1 text-xs font-medium text-[#165B3C] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] rounded-md cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingLessonId === lesson.id}
                        onClick={async () => {
                          setDeletingLessonId(lesson.id);
                          try {
                            await deleteLesson(selectedBuilderCourse.id, lesson.id);
                          } finally {
                            setDeletingLessonId(null);
                          }
                        }}
                        aria-label={`Delete lesson ${lesson.title}`}
                        className="p-1.5 text-[#6B7280] hover:text-red-600 border border-[#E5E7EB] rounded-md bg-[#FFFFFF] cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="border border-[#E5E7EB] rounded-md p-8 text-center text-xs text-[#6B7280]">
              Create a course to open the Lesson Builder.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GRADEBOOK & ROSTER */}
      {activeTab === 'gradebook' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={gbSearch}
                  onChange={(e) => setGbSearch(e.target.value)}
                  placeholder="Search student or email..."
                  aria-label="Search gradebook students"
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C] w-52"
                />
              </div>

              <select
                value={gbCourseFilter}
                onChange={(e) => setGbCourseFilter(e.target.value)}
                aria-label="Filter gradebook by course"
                className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222]"
              >
                <option value="all">All My Courses</option>
                {ownedCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>

              <select
                value={gbTierFilter}
                onChange={(e) =>
                  setGbTierFilter(e.target.value as 'all' | 'Unranked' | KaggleTier)
                }
                aria-label="Filter gradebook by Kaggle tier"
                className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222]"
              >
                <option value="all">All Tiers</option>
                <option value="Grandmaster">Grandmaster</option>
                <option value="Master">Master</option>
                <option value="Expert">Expert</option>
                <option value="Contributor">Contributor</option>
                <option value="Novice">Novice</option>
                <option value="Unranked">Quiz Pending</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV ({filteredGradebook.length})</span>
            </button>
          </div>

          <div className="border border-[#E5E7EB] rounded-md overflow-x-auto bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F7F7] border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="py-2.5 px-4 font-medium">Student</th>
                  <th className="py-2.5 px-4 font-medium">Course</th>
                  <th className="py-2.5 px-4 font-medium">Completion</th>
                  <th className="py-2.5 px-4 font-medium">Quiz Score</th>
                  <th className="py-2.5 px-4 font-medium">Kaggle Tier Badge</th>
                  <th className="py-2.5 px-4 font-medium text-right">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredGradebook.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[#6B7280]">
                      No student records match the active gradebook filters.
                    </td>
                  </tr>
                ) : (
                  filteredGradebook.map((row) => (
                    <tr key={row.enrollmentId} className="hover:bg-[#F7F7F7]/60 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#222222]">{row.studentName}</p>
                        <p className="text-[11px] text-[#6B7280]">{row.studentEmail || row.studentHeadline}</p>
                      </td>
                      <td className="py-3 px-4 text-[#222222] max-w-[200px] truncate">
                        {row.courseTitle}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-[#E5E7EB] rounded-sm overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                row.status === 'completed' ? 'bg-emerald-700' : 'bg-[#165B3C]'
                              }`}
                              style={{ width: `${row.progressPercent}%` }}
                            />
                          </div>
                          <span className="tabular-nums text-[#222222] font-medium">
                            {row.progressPercent}%
                          </span>
                          <span className="text-[11px] text-[#6B7280] tabular-nums">
                            ({row.completedLessons}/{row.totalLessons})
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#222222]">
                        {row.quizScorePercent != null ? `${row.quizScorePercent}%` : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {row.quizTier ? (
                          <KaggleTierBadge tier={row.quizTier} size="xs" />
                        ) : (
                          <span className="text-[#6B7280]">Not taken</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-[#6B7280] tabular-nums whitespace-nowrap">
                        {formatRelativeTime(row.lastActiveAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: LEARNER PRESENCE INSPECTOR */}
      {activeTab === 'presence' && (
        <div className="space-y-6">
          <PresenceHeatmapView />

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#222222]">
              Student Activity & Engagement Check
            </h2>
            <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB] bg-[#FFFFFF]">
              {inactiveStudents.length === 0 ? (
                <p className="p-4 text-xs text-[#6B7280]">No enrolled students to inspect.</p>
              ) : (
                inactiveStudents.map((st) => {
                  const lowActivity = st.minutes < 60;
                  return (
                    <div
                      key={st.uid}
                      className="p-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {lowActivity && (
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#222222] truncate">{st.name}</p>
                          <p className="text-[#6B7280] tabular-nums">
                            {st.courses} enrolled {st.courses === 1 ? 'course' : 'courses'} · last
                            active {formatRelativeTime(st.lastActive)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="font-mono font-medium text-[#222222]">
                          {st.minutes} min
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                            lowActivity
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          }`}
                        >
                          {lowActivity ? 'Low Activity' : 'Active'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: Q&A TRIAGE & FORUM MODERATION */}
      {activeTab === 'triage' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'unanswered', label: 'Unanswered Queue' },
                  { id: 'all', label: 'All Course Threads' },
                  { id: 'pinned', label: 'Pinned' },
                  { id: 'locked', label: 'Locked' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTriageFilter(f.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    triageFilter === f.id
                      ? 'bg-[#222222] text-[#FFFFFF] border-[#222222]'
                      : 'bg-[#FFFFFF] text-[#6B7280] border-[#E5E7EB] hover:text-[#222222]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#6B7280] tabular-nums">
              {triagePosts.length} {triagePosts.length === 1 ? 'thread' : 'threads'}
            </span>
          </div>

          <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB] bg-[#FFFFFF]">
            {triagePosts.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#6B7280]">
                No threads in this moderation queue.
              </p>
            ) : (
              triagePosts.map((post) => {
                const c = courseById.get(post.courseId);
                const badge = authorBadges[post.authorId]?.[post.courseId];
                return (
                  <div
                    key={post.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#F7F7F7]/50 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                        <span className="font-medium text-[#165B3C]">
                          {c ? `c/${c.slug}` : post.courseId}
                        </span>
                        <span>·</span>
                        <span className="font-medium text-[#222222]">{post.flair}</span>
                        {post.pinned && <span className="text-[#165B3C]">· Pinned</span>}
                        {post.locked && <span className="text-amber-700">· Locked</span>}
                        <span>·</span>
                        <span>{post.authorName}</span>
                        {badge && (
                          <KaggleTierBadge
                            tier={badge.tier}
                            scorePercent={badge.scorePercent}
                            size="xs"
                          />
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[#222222]">{post.title}</p>
                      <p className="text-xs text-[#6B7280] line-clamp-1">{post.body}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void togglePinPost(post.id, !post.pinned)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E5E7EB] rounded-md text-[#222222] hover:bg-[#F7F7F7] cursor-pointer"
                      >
                        <Pin className="w-3 h-3" />
                        <span>{post.pinned ? 'Unpin' : 'Pin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleLockPost(post.id, !post.locked)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E5E7EB] rounded-md text-[#222222] hover:bg-[#F7F7F7] cursor-pointer"
                      >
                        {post.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{post.locked ? 'Unlock' : 'Lock'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCourse(post.courseId, 'forum')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[#222222] text-[#FFFFFF] hover:bg-[#333333] rounded-md cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Open</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete thread ${post.title}`}
                        onClick={() => void deleteForumPost(post.id)}
                        className="p-1.5 text-[#6B7280] hover:text-red-600 border border-[#E5E7EB] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Lesson Editor Modal for Builder */}
      {selectedBuilderCourse && editingLesson !== undefined && (
        <LessonEditorModal
          courseId={selectedBuilderCourse.id}
          existingLesson={editingLesson}
          nextOrder={builderLessons.length + 1}
          onClose={() => setEditingLesson(undefined)}
        />
      )}
    </div>
  );
}
