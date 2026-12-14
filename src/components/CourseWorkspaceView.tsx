import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Edit3, Lock, Plus, Trash2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { Course, Lesson } from '../types/kagglearn';
import { LessonViewer } from './LessonViewer';
import { CourseForumView } from './CourseForumView';
import { CourseQuizView } from './CourseQuizView';
import { PresenceHeatmapView } from './PresenceHeatmapView';
import { LessonEditorModal } from './LessonEditorModal';
import { KaggleTierBadge } from './KaggleTierBadge';
import { CourseThumbnail } from './CourseThumbnail';

export type CourseWorkspaceTab = 'overview' | 'lesson' | 'quiz' | 'forum' | 'activity';

interface CourseWorkspaceViewProps {
  course: Course;
  initialTab?: CourseWorkspaceTab;
  initialLessonId?: string;
  onBack: () => void;
  onEditCourse: (course: Course) => void;
}

export function CourseWorkspaceView({
  course,
  initialTab = 'overview',
  initialLessonId,
  onBack,
  onEditCourse,
}: CourseWorkspaceViewProps) {
  const {
    currentUser,
    lessonsByCourse,
    courseQuizzes,
    quizSubmissions,
    enrollments,
    posts,
    effectiveRole,
    hasForumAccess,
    enrollInCourse,
    deleteLesson,
    logPresence,
  } = usePlatform();

  const isStudent = effectiveRole === 'student';
  const isCourseOwner =
    effectiveRole === 'admin' ||
    (effectiveRole === 'teacher' && course.instructorId === currentUser.uid);

  const lessons = useMemo(
    () => [...(lessonsByCourse[course.id] || [])].sort((a, b) => a.order - b.order),
    [lessonsByCourse, course.id],
  );

  const enrollment = useMemo(
    () => (isStudent ? enrollments.find((e) => e.courseId === course.id) ?? null : null),
    [isStudent, enrollments, course.id],
  );

  const myQuizSubmission = useMemo(
    () =>
      isStudent
        ? quizSubmissions.find(
            (s) => s.courseId === course.id && s.userId === currentUser.uid,
          ) ?? null
        : null,
    [isStudent, quizSubmissions, course.id, currentUser.uid],
  );

  const quizQuestionCount = (courseQuizzes[course.id] || []).length;
  const forumAllowed = hasForumAccess(course.id);

  const coursePostCount = useMemo(
    () => posts.filter((p) => p.courseId === course.id).length,
    [posts, course.id],
  );

  const [activeTab, setActiveTab] = useState<CourseWorkspaceTab>(initialTab);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLessonId || enrollment?.lastLessonId || lessons[0]?.id || '',
  );
  const [editingLesson, setEditingLesson] = useState<Lesson | null | undefined>(undefined);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [course.id, initialTab]);

  useEffect(() => {
    if (initialLessonId) {
      setSelectedLessonId(initialLessonId);
      return;
    }
    if (lessons.length > 0 && !lessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(enrollment?.lastLessonId || lessons[0].id);
    }
  }, [lessons, selectedLessonId, enrollment?.lastLessonId, initialLessonId]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) || lessons[0] || null,
    [lessons, selectedLessonId],
  );

  const openLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setActiveTab('lesson');
    if (isStudent) {
      void logPresence(course.id, 'lesson_view', 5);
    }
  };

  const handleEnroll = async () => {
    if (!isStudent) return;
    setEnrolling(true);
    try {
      await enrollInCourse(course.id);
    } finally {
      setEnrolling(false);
    }
  };

  const nextIncompleteLesson =
    lessons.find((l) => !enrollment?.completedLessonIds.includes(l.id)) || lessons[0] || null;

  const tabs: { id: CourseWorkspaceTab; label: string; locked?: boolean }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'lesson', label: `Lessons (${lessons.length})` },
    {
      id: 'quiz',
      label: isStudent
        ? myQuizSubmission
          ? `Quiz (${myQuizSubmission.scorePercent}%)`
          : `Quiz (${quizQuestionCount}Q · 1 Attempt)`
        : `Quiz Preview (${quizQuestionCount}Q)`,
    },
    {
      id: 'forum',
      label: forumAllowed ? `Forum (${coursePostCount})` : 'Forum (Locked)',
      locked: !forumAllowed,
    },
    { id: 'activity', label: isStudent ? 'Study Activity' : 'Cohort Activity' },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Course Header Bar */}
      <div className="border-b border-[#E5E7EB] pb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#222222] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <span aria-hidden="true" className="text-[#E5E7EB]">
              /
            </span>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#171715] truncate">
              {course.title}
            </h1>
            {myQuizSubmission && (
              <KaggleTierBadge
                tier={myQuizSubmission.tier}
                scorePercent={myQuizSubmission.scorePercent}
                size="sm"
              />
            )}
            {!isStudent && (
              <span className="px-2 py-0.5 text-[11px] font-medium bg-[#F7F7F7] border border-[#E5E7EB] text-[#6B7280] rounded">
                {effectiveRole === 'admin'
                  ? 'Admin Governance Mode'
                  : isCourseOwner
                    ? 'Instructor Mode'
                    : 'Faculty Read-Only Preview'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCourseOwner && (
              <>
                <button
                  type="button"
                  onClick={() => onEditCourse(course)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] active:scale-[0.98] rounded-md cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Course</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLesson(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Lesson</span>
                </button>
              </>
            )}

            {/* Strict Student-Only Enrollment Action */}
            {isStudent && !enrollment && (
              <button
                type="button"
                disabled={enrolling}
                onClick={() => void handleEnroll()}
                className="px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md cursor-pointer"
              >
                {enrolling ? 'Enrolling...' : 'Enroll in Course'}
              </button>
            )}
          </div>
        </div>

        {/* Clean Underline Section Tabs with Animated layoutId Indicator */}
        <div className="flex items-center gap-6 overflow-x-auto text-xs font-medium border-t border-[#E5E7EB] pt-3 -mb-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative pb-3 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'text-[#222222]' : 'text-[#6B7280] hover:text-[#222222]'
                }`}
              >
                {tab.locked && <Lock className="w-3 h-3 text-[#6B7280]" />}
                <span>{tab.label}</span>
                {active && (
                  <motion.span
                    layoutId="course-workspace-tab-underline"
                    className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#165B3C]"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Course Overview */}
      {activeTab === 'overview' && (
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs text-[#6B7280] tabular-nums">
                {course.level} · {course.category} · {lessons.length} lessons ·{' '}
                {course.estimatedHours} hours · c/{course.slug}
              </p>
              <p className="text-sm text-[#222222] leading-relaxed">{course.description}</p>
            </div>

            {course.objectives && course.objectives.length > 0 && (
              <section className="space-y-2 border-t border-[#E5E7EB] pt-5">
                <h2 className="text-sm font-semibold text-[#222222]">Learning Objectives</h2>
                <ul className="space-y-1.5 text-sm text-[#222222]">
                  {course.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#165B3C] mt-0.5 shrink-0" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Structured Lesson List */}
            <section className="space-y-3 border-t border-[#E5E7EB] pt-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#222222]">Course Syllabus</h2>
                {isStudent && enrollment && (
                  <span className="text-xs text-[#6B7280] tabular-nums">
                    {enrollment.completedLessonIds.length} of {lessons.length} completed (
                    {enrollment.progressPercent}%)
                  </span>
                )}
              </div>

              {lessons.length === 0 ? (
                <div className="border border-[#E5E7EB] rounded-md p-6 bg-[#F7F7F7] text-xs text-[#6B7280]">
                  No lessons published yet.
                </div>
              ) : (
                <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB] bg-[#FFFFFF]">
                  {lessons.map((lesson, idx) => {
                    const completed =
                      isStudent && (enrollment?.completedLessonIds.includes(lesson.id) ?? false);
                    return (
                      <div
                        key={lesson.id}
                        className="p-4 flex items-center justify-between gap-4 hover:bg-[#F7F7F7]/60 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-full text-xs font-medium flex items-center justify-center shrink-0 tabular-nums ${
                              completed
                                ? 'bg-emerald-600 text-[#FFFFFF]'
                                : 'bg-[#F7F7F7] border border-[#E5E7EB] text-[#6B7280]'
                            }`}
                          >
                            {completed ? <Check className="w-3 h-3" /> : idx + 1}
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <button
                              type="button"
                              onClick={() => openLesson(lesson.id)}
                              className="text-left text-sm font-medium text-[#171715] hover:text-[#165B3C] cursor-pointer"
                            >
                              {lesson.title}
                            </button>
                            <p className="text-xs text-[#6B7280]">{lesson.summary}</p>
                            <p className="text-xs text-[#6B7280] tabular-nums">
                              {lesson.durationMinutes} min · {lesson.mediaType}
                              {lesson.attachments.length > 0
                                ? ` · ${lesson.attachments.length} file${lesson.attachments.length === 1 ? '' : 's'}`
                                : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isCourseOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingLesson(lesson)}
                                className="px-2.5 py-1.5 text-xs font-medium text-[#6B7280] hover:text-[#222222] border border-[#E5E7EB] rounded-md bg-[#FFFFFF] cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${lesson.title}`}
                                onClick={() => void deleteLesson(course.id, lesson.id)}
                                className="p-1.5 text-[#6B7280] hover:text-red-600 border border-[#E5E7EB] rounded-md bg-[#FFFFFF] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openLesson(lesson.id)}
                            className="px-3 py-1.5 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] rounded-md whitespace-nowrap cursor-pointer"
                          >
                            {!isStudent ? 'Preview' : completed ? 'Review' : 'Open'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right Overview Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="border border-[#E5E3DC] rounded-xl overflow-hidden bg-[#FAF9F6]">
              <CourseThumbnail
                courseId={course.id}
                title={course.title}
                thumbnailUrl={course.thumbnailUrl}
                className="aspect-[16/10] w-full"
                topKicker={`${course.level} · ${course.category}`}
                interactive={false}
              />
              <div className="p-5 space-y-4">
              {isStudent && enrollment && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-medium text-[#222222]">Course Progress</span>
                    <span className="font-semibold text-[#222222]">{enrollment.progressPercent}%</span>
                  </div>
                  <div className="h-2 bg-[#E5E7EB] rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        enrollment.status === 'completed' ? 'bg-emerald-700' : 'bg-[#165B3C]'
                      }`}
                      style={{ width: `${enrollment.progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Student Primary CTAs ONLY */}
              {isStudent && (
                <div className="space-y-2">
                  {enrollment && nextIncompleteLesson ? (
                    <button
                      type="button"
                      onClick={() => openLesson(nextIncompleteLesson.id)}
                      className="w-full py-2 px-4 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] transition-all rounded-md cursor-pointer"
                    >
                      {enrollment.completedLessonIds.length > 0
                        ? 'Continue Learning'
                        : 'Start Course'}
                    </button>
                  ) : !enrollment ? (
                    <button
                      type="button"
                      disabled={enrolling}
                      onClick={() => void handleEnroll()}
                      className="w-full py-2 px-4 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] transition-all rounded-md cursor-pointer"
                    >
                      {enrolling ? 'Enrolling...' : 'Enroll in Course'}
                    </button>
                  ) : null}

                  {enrollment && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('quiz')}
                      className="w-full py-2 px-4 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] active:scale-[0.98] rounded-md cursor-pointer"
                    >
                      {myQuizSubmission
                        ? `View Final Quiz (${myQuizSubmission.tier})`
                        : 'Take Graded Quiz (1 Attempt)'}
                    </button>
                  )}
                </div>
              )}

              {/* Instructor / Admin Management Quick Actions */}
              {!isStudent && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (lessons[0]) openLesson(lessons[0].id);
                      else setActiveTab('lesson');
                    }}
                    className="w-full py-2 px-4 text-xs font-medium text-[#FFFFFF] bg-[#222222] hover:bg-[#333333] active:scale-[0.98] rounded-md cursor-pointer"
                  >
                    Preview Course Lessons
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('quiz')}
                    className="w-full py-2 px-4 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] rounded-md cursor-pointer"
                  >
                    Inspect Quiz & Scores
                  </button>
                </div>
              )}

              <dl className="border-t border-[#E5E7EB] pt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Instructor</dt>
                  <dd className="font-medium text-[#222222]">{course.instructorName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Level</dt>
                  <dd className="font-medium text-[#222222]">{course.level}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Estimated Duration</dt>
                  <dd className="font-medium text-[#222222] tabular-nums">
                    {course.estimatedHours} hours
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Enrolled Learners</dt>
                  <dd className="font-medium text-[#222222] tabular-nums">
                    {course.enrolledCount}
                  </dd>
                </div>
              </dl>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Focused Lesson Interface */}
      {activeTab === 'lesson' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Course Lesson Navigation */}
          <aside className="lg:col-span-3 border border-[#E5E7EB] rounded-md bg-[#F7F7F7] p-3 space-y-3 lg:sticky lg:top-16">
            <div className="px-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#222222]">Syllabus</span>
                {isStudent && enrollment && (
                  <span className="text-[#6B7280] tabular-nums">{enrollment.progressPercent}%</span>
                )}
              </div>
              {isStudent && enrollment && (
                <div className="h-1.5 bg-[#E5E7EB] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#165B3C] transition-all duration-300"
                    style={{ width: `${enrollment.progressPercent}%` }}
                  />
                </div>
              )}
            </div>

            <nav aria-label="Course lessons" className="space-y-0.5">
              {lessons.map((lesson, idx) => {
                const isSelected = activeLesson?.id === lesson.id;
                const isCompleted =
                  isStudent && (enrollment?.completedLessonIds.includes(lesson.id) ?? false);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => openLesson(lesson.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-md text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFFFFF] text-[#222222] font-semibold border border-[#E5E7EB]'
                        : 'text-[#6B7280] hover:text-[#222222] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[10px] shrink-0 tabular-nums ${
                        isCompleted
                          ? 'bg-emerald-600 text-[#FFFFFF]'
                          : isSelected
                            ? 'bg-[#165B3C] text-[#FFFFFF]'
                            : 'bg-[#E5E7EB] text-[#6B7280]'
                      }`}
                    >
                      {isCompleted ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug">{lesson.title}</span>
                      <span className="block text-[11px] text-[#6B7280] font-normal tabular-nums mt-0.5">
                        {lesson.durationMinutes} min
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>

            {isCourseOwner && (
              <button
                type="button"
                onClick={() => setEditingLesson(null)}
                className="w-full py-1.5 px-2.5 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] rounded-md cursor-pointer"
              >
                + Add Lesson
              </button>
            )}
          </aside>

          {/* Center Lesson Content */}
          <div className="lg:col-span-9">
            {activeLesson ? (
              <LessonViewer
                course={course}
                lesson={activeLesson}
                lessonIndex={lessons.findIndex((l) => l.id === activeLesson.id)}
                totalLessons={lessons.length}
                isCompleted={
                  isStudent && (enrollment?.completedLessonIds.includes(activeLesson.id) ?? false)
                }
                canEdit={isCourseOwner}
                onEditLesson={() => setEditingLesson(activeLesson)}
                onDeleteLesson={
                  isCourseOwner
                    ? () => void deleteLesson(course.id, activeLesson.id)
                    : undefined
                }
                onOpenDiscussions={() => setActiveTab('forum')}
                onSelectPrev={
                  lessons.findIndex((l) => l.id === activeLesson.id) > 0
                    ? () => {
                        const prev = lessons[lessons.findIndex((l) => l.id === activeLesson.id) - 1];
                        if (prev) openLesson(prev.id);
                      }
                    : undefined
                }
                onSelectNext={
                  lessons.findIndex((l) => l.id === activeLesson.id) < lessons.length - 1
                    ? () => {
                        const next = lessons[lessons.findIndex((l) => l.id === activeLesson.id) + 1];
                        if (next) openLesson(next.id);
                      }
                    : undefined
                }
              />
            ) : (
              <div className="border border-[#E5E7EB] rounded-md p-8 text-center text-xs text-[#6B7280]">
                No lessons available in this course yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: One-Attempt Graded Course Quiz */}
      {activeTab === 'quiz' && (
        <CourseQuizView course={course} onEnroll={isStudent ? () => void handleEnroll() : undefined} />
      )}

      {/* TAB 4: Dedicated Gated Course Forum */}
      {activeTab === 'forum' && (
        <CourseForumView course={course} onEnroll={isStudent ? () => void handleEnroll() : undefined} />
      )}

      {/* TAB 5: Course Presence Heatmap */}
      {activeTab === 'activity' && <PresenceHeatmapView defaultCourseId={course.id} />}

      {/* Lesson Editor Modal */}
      {editingLesson !== undefined && (
        <LessonEditorModal
          courseId={course.id}
          existingLesson={editingLesson}
          nextOrder={lessons.length + 1}
          onClose={() => setEditingLesson(undefined)}
        />
      )}
    </div>
  );
}
