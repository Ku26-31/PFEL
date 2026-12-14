import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { Course } from '../types/kagglearn';
import type { CourseWorkspaceTab } from './CourseWorkspaceView';
import { AnimatedNumber, KaggleTierBadge } from './KaggleTierBadge';
import { CourseThumbnail } from './CourseThumbnail';

interface RoleDashboardViewProps {
  onOpenCourse: (courseId: string, initialTab?: CourseWorkspaceTab, lessonId?: string) => void;
  onNavigateCatalog: () => void;
  onNavigateHeatmap: () => void;
}

export function RoleDashboardView({
  onOpenCourse,
  onNavigateCatalog,
  onNavigateHeatmap,
}: RoleDashboardViewProps) {
  const {
    currentUser,
    courses,
    lessonsByCourse,
    enrollments,
    quizSubmissions,
    presenceLogs,
    enrollInCourse,
  } = usePlatform();

  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);

  const enrollmentByCourse = useMemo(() => {
    const map = new Map<string, (typeof enrollments)[number]>();
    for (const e of enrollments) map.set(e.courseId, e);
    return map;
  }, [enrollments]);

  const submissionByCourse = useMemo(() => {
    const map = new Map<string, (typeof quizSubmissions)[number]>();
    for (const s of quizSubmissions) {
      if (s.userId === currentUser.uid) map.set(s.courseId, s);
    }
    return map;
  }, [quizSubmissions, currentUser.uid]);

  const courseById = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  const enrolledCourses = courses.filter((c) => enrollmentByCourse.has(c.id));
  const recommendedCourses = courses.filter((c) => !enrollmentByCourse.has(c.id));
  const completedLessonsTotal = enrollments.reduce(
    (sum, e) => sum + e.completedLessonIds.length,
    0,
  );
  const totalMinutes = presenceLogs.reduce((sum, p) => sum + p.minutes, 0);
  const myBadges = quizSubmissions.filter((s) => s.userId === currentUser.uid);

  const continueEnrollment =
    enrollments.find((e) => e.status !== 'completed') ?? enrollments[0] ?? null;
  const continueCourse = continueEnrollment
    ? courseById.get(continueEnrollment.courseId) ?? null
    : null;
  const continueLessons = continueCourse ? lessonsByCourse[continueCourse.id] || [] : [];
  const nextLesson =
    continueLessons.find((l) => !continueEnrollment?.completedLessonIds.includes(l.id)) ??
    continueLessons[0] ??
    null;

  const recentLogs = presenceLogs.slice(0, 5);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Editorial Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E5E3DC] pb-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-[#171715]">
            Welcome back, {currentUser.displayName}
          </h1>
          <p className="text-xs text-[#62605B] tabular-nums">
            {enrolledCourses.length} enrolled courses · {completedLessonsTotal} lessons completed ·{' '}
            {myBadges.length} tier {myBadges.length === 1 ? 'badge' : 'badges'} earned ·{' '}
            {totalMinutes} study minutes logged
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateCatalog}
          className="text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer whitespace-nowrap"
        >
          Browse all courses →
        </button>
      </div>

      {/* Continue Learning Section */}
      {continueCourse && continueEnrollment ? (
        <section aria-labelledby="continue-learning-heading" className="space-y-3">
          <h2 id="continue-learning-heading" className="text-sm font-semibold text-[#171715]">
            Continue Learning
          </h2>
          <div className="group border border-[#E5E3DC] rounded-xl overflow-hidden bg-[#FAF9F6] hover:border-[#CFCBC0] transition-colors flex flex-col sm:flex-row">
            <button
              type="button"
              onClick={() => onOpenCourse(continueCourse.id, 'lesson', nextLesson?.id)}
              className="sm:w-56 shrink-0 cursor-pointer focus:outline-none"
              aria-label={`Resume ${continueCourse.title}`}
            >
              <CourseThumbnail
                courseId={continueCourse.id}
                title={continueCourse.title}
                thumbnailUrl={continueCourse.thumbnailUrl}
                className="aspect-[16/10] sm:aspect-auto sm:h-full w-full"
                topKicker={continueCourse.level}
              />
            </button>
            <div className="p-5 flex-1 flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs text-[#62605B] tabular-nums">
                  {continueCourse.level} · {continueCourse.category} ·{' '}
                  {continueEnrollment.progressPercent}% complete
                </p>
                <p className="font-display text-lg font-semibold text-[#171715]">
                  {continueCourse.title}
                </p>
                {nextLesson && (
                  <p className="text-xs text-[#62605B]">
                    Next lesson:{' '}
                    <span className="text-[#171715] font-medium">{nextLesson.title}</span> (
                    {nextLesson.durationMinutes} min)
                  </p>
                )}
                <div className="w-full max-w-sm h-1.5 bg-[#E5E3DC] rounded-sm overflow-hidden mt-2">
                  <div
                    className="h-full bg-[#165B3C] transition-all duration-500"
                    style={{ width: `${continueEnrollment.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenCourse(continueCourse.id, 'quiz')}
                  className="px-3.5 py-2 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
                >
                  {submissionByCourse.has(continueCourse.id) ? 'Quiz Grade' : 'Take Quiz'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCourse(continueCourse.id, 'lesson', nextLesson?.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] transition-all rounded-md whitespace-nowrap cursor-pointer"
                >
                  <span>Resume Lesson</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="border border-[#E5E3DC] rounded-md bg-[#FAF9F6]">
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#171715]">No active course enrollments</p>
              <p className="text-xs text-[#62605B]">
                Choose a course below or explore the catalog to start learning and unlock course
                forums.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateCatalog}
              className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
            >
              Browse Courses
            </button>
          </div>
        </section>
      )}

      {/* Compact Progress Summary Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 border border-[#E5E3DC] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#E5E3DC] bg-[#FFFFFF]">
        <div className="p-4">
          <p className="text-xs text-[#62605B]">Enrolled Courses</p>
          <p className="text-lg font-semibold text-[#171715] mt-0.5">
            <AnimatedNumber value={enrolledCourses.length} />
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#62605B]">Lessons Completed</p>
          <p className="text-lg font-semibold text-[#171715] mt-0.5">
            <AnimatedNumber value={completedLessonsTotal} />
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#62605B]">Tier Badges Earned</p>
          <p className="text-lg font-semibold text-[#171715] mt-0.5">
            <AnimatedNumber value={myBadges.length} />
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#62605B]">Study Time</p>
          <p className="text-lg font-semibold text-[#171715] mt-0.5">
            <AnimatedNumber value={totalMinutes} suffix=" min" />
          </p>
        </div>
      </section>

      {/* Earned Proficiency Tier Badges Strip */}
      {myBadges.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#171715]">Earned Proficiency Tier Badges</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myBadges.map((sub) => {
              const c = courseById.get(sub.courseId);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onOpenCourse(sub.courseId, 'quiz')}
                  className="text-left p-3.5 border border-[#E5E3DC] rounded-md bg-[#FFFFFF] hover:-translate-y-0.5 hover:shadow-sm transition-all flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-[#171715] truncate">
                      {c?.title || sub.courseId}
                    </p>
                    <p className="text-[11px] text-[#62605B] tabular-nums">
                      {sub.correctCount}/{sub.totalQuestions} correct · Final grade
                    </p>
                  </div>
                  <KaggleTierBadge tier={sub.tier} scorePercent={sub.scorePercent} size="sm" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Enrolled Courses List */}
      {enrolledCourses.length > 0 && (
        <section aria-labelledby="enrolled-courses-heading" className="space-y-3">
          <h2 id="enrolled-courses-heading" className="text-sm font-semibold text-[#171715]">
            Enrolled Courses
          </h2>
          <div className="border border-[#E5E3DC] rounded-md divide-y divide-[#E5E3DC] bg-[#FFFFFF]">
            {enrolledCourses.map((course) => {
              const enr = enrollmentByCourse.get(course.id)!;
              const sub = submissionByCourse.get(course.id);
              const lessonTotal = lessonsByCourse[course.id]?.length || course.lessonCount;
              return (
                <div
                  key={course.id}
                  className="group p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, 'overview')}
                      className="shrink-0 cursor-pointer focus:outline-none"
                      aria-label={`Open ${course.title}`}
                    >
                      <CourseThumbnail
                        courseId={course.id}
                        title={course.title}
                        thumbnailUrl={course.thumbnailUrl}
                        className="w-16 h-12 rounded-md border border-[#E5E3DC]"
                      />
                    </button>
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.id, 'overview')}
                          className="text-left text-sm font-semibold text-[#171715] hover:text-[#165B3C] cursor-pointer"
                        >
                          {course.title}
                        </button>
                        {sub && (
                          <KaggleTierBadge
                            tier={sub.tier}
                            scorePercent={sub.scorePercent}
                            size="xs"
                          />
                        )}
                      </div>
                      <p className="text-xs text-[#62605B] tabular-nums">
                        {course.level} · {enr.completedLessonIds.length} of {lessonTotal} lessons ·{' '}
                        {course.estimatedHours}h · {course.instructorName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-28 space-y-1">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span
                          className={
                            enr.status === 'completed'
                              ? 'text-[#165B3C] font-medium'
                              : 'text-[#62605B]'
                          }
                        >
                          {enr.status === 'completed' ? 'Completed' : 'In progress'}
                        </span>
                        <span className="font-medium text-[#171715]">{enr.progressPercent}%</span>
                      </div>
                      <div className="h-1.5 bg-[#E5E3DC] rounded-sm overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            enr.status === 'completed' ? 'bg-emerald-700' : 'bg-[#165B3C]'
                          }`}
                          style={{ width: `${enr.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, 'quiz')}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#165B3C] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] rounded-md whitespace-nowrap cursor-pointer"
                    >
                      {sub ? 'Grade' : 'Quiz'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, 'overview')}
                      className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Two-column: Recent Activity & Recommended Courses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#171715]">Recent Study Activity</h2>
            <button
              type="button"
              onClick={onNavigateHeatmap}
              className="text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer"
            >
              View heatmap →
            </button>
          </div>
          <div className="border border-[#E5E3DC] rounded-md divide-y divide-[#E5E3DC] bg-[#FFFFFF]">
            {recentLogs.length === 0 ? (
              <p className="p-4 text-xs text-[#62605B]">No recorded study sessions yet.</p>
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#171715] truncate">{log.courseTitle}</p>
                    <p className="text-xs text-[#62605B] tabular-nums">
                      {log.dayOfWeek} {log.timeBlock} · {log.weekKey} ·{' '}
                      {log.actionType.replace('_', ' ')}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#171715] tabular-nums shrink-0">
                    {log.minutes}m
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {recommendedCourses.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#171715]">Recommended Courses</h2>
            <div className="border border-[#E5E3DC] rounded-md divide-y divide-[#E5E3DC] bg-[#FFFFFF]">
              {recommendedCourses.map((course) => (
                <div key={course.id} className="group p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, 'overview')}
                      className="shrink-0 cursor-pointer focus:outline-none"
                      aria-label={`Preview ${course.title}`}
                    >
                      <CourseThumbnail
                        courseId={course.id}
                        title={course.title}
                        thumbnailUrl={course.thumbnailUrl}
                        className="w-14 h-10 rounded-md border border-[#E5E3DC]"
                      />
                    </button>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id, 'overview')}
                        className="text-left text-xs font-semibold text-[#171715] hover:text-[#165B3C] truncate block cursor-pointer"
                      >
                        {course.title}
                      </button>
                      <p className="text-xs text-[#62605B] tabular-nums">
                        {course.level} · {course.lessonCount} lessons · {course.estimatedHours}h
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyCourseId === course.id}
                    onClick={async () => {
                      setBusyCourseId(course.id);
                      try {
                        await enrollInCourse(course.id);
                      } finally {
                        setBusyCourseId(null);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {busyCourseId === course.id ? 'Enrolling...' : 'Enroll'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
