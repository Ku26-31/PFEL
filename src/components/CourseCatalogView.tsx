import React, { useMemo, useState } from 'react';
import { Database, Plus, Search, Star } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { KNOWLEDGE_LEVELS, type Course, type KnowledgeLevel } from '../types/kagglearn';
import { filterCourses } from '../utils/logic';
import { KaggleTierBadge } from './KaggleTierBadge';
import { CourseThumbnail } from './CourseThumbnail';

interface CourseCatalogViewProps {
  globalSearch: string;
  onOpenCourse: (courseId: string) => void;
  onCreateCourse: () => void;
  onEditCourse: (course: Course) => void;
}

export function CourseCatalogView({
  globalSearch,
  onOpenCourse,
  onCreateCourse,
  onEditCourse,
}: CourseCatalogViewProps) {
  const {
    currentUser,
    courses,
    lessonsByCourse,
    enrollments,
    quizSubmissions,
    posts,
    effectiveRole,
    enrollInCourse,
    loadSampleCourses,
  } = usePlatform();

  const [selectedLevel, setSelectedLevel] = useState<'All' | KnowledgeLevel>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [enrollmentFilter, setEnrollmentFilter] = useState<
    'all' | 'enrolled' | 'not_enrolled' | 'completed'
  >('all');
  const [localSearch, setLocalSearch] = useState('');
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const isStudent = effectiveRole === 'student';
  const canManage = effectiveRole === 'teacher' || effectiveRole === 'admin';

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      if (c.category) set.add(c.category);
    }
    return ['All', ...Array.from(set)];
  }, [courses]);

  const enrollmentByCourse = useMemo(() => {
    const map = new Map<string, (typeof enrollments)[number]>();
    if (isStudent) {
      for (const e of enrollments) map.set(e.courseId, e);
    }
    return map;
  }, [isStudent, enrollments]);

  const mySubmissionByCourse = useMemo(() => {
    const map = new Map<string, (typeof quizSubmissions)[number]>();
    if (isStudent) {
      for (const s of quizSubmissions) {
        if (s.userId === currentUser.uid) map.set(s.courseId, s);
      }
    }
    return map;
  }, [isStudent, quizSubmissions, currentUser.uid]);

  const threadCountByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of posts) map.set(p.courseId, (map.get(p.courseId) || 0) + 1);
    return map;
  }, [posts]);

  const combinedQuery = (localSearch || globalSearch).trim();

  const enrollmentRecord = useMemo(() => {
    const rec: Record<string, (typeof enrollments)[number] | undefined> = {};
    if (isStudent) {
      for (const e of enrollments) rec[e.courseId] = e;
    }
    return rec;
  }, [isStudent, enrollments]);

  const filtered = useMemo(() => {
    const base = filterCourses(courses, enrollmentRecord, {
      level: selectedLevel,
      enrollmentStatus: isStudent ? enrollmentFilter : 'all',
      search: combinedQuery,
    });
    if (selectedCategory === 'All') return base;
    return base.filter((c) => c.category === selectedCategory);
  }, [courses, enrollmentRecord, selectedLevel, isStudent, enrollmentFilter, combinedQuery, selectedCategory]);

  const levelCounts = useMemo(() => {
    const counts: Record<string, number> = { All: courses.length };
    for (const lvl of KNOWLEDGE_LEVELS) {
      counts[lvl] = courses.filter((c) => c.level === lvl).length;
    }
    return counts;
  }, [courses]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E5E3DC] pb-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-[#171715]">
            {isStudent ? 'Course Catalog' : 'Platform Course Catalog'}
          </h1>
          <p className="text-xs text-[#62605B] tabular-nums">
            {isStudent
              ? `Short lessons, one-attempt proficiency quizzes, and dedicated course forums. ${courses.length} courses available.`
              : `Inspect curriculum across ${courses.length} courses. Open any course in ${effectiveRole === 'admin' ? 'Admin Governance' : 'Instructor'} Mode.`}
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            {effectiveRole === 'admin' && (
              <button
                type="button"
                disabled={seeding}
                onClick={async () => {
                  setSeeding(true);
                  try {
                    await loadSampleCourses();
                  } finally {
                    setSeeding(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Database className="w-3.5 h-3.5" />
                <span>{seeding ? 'Syncing...' : 'Sync Sample Courses'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCreateCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Course</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by knowledge level">
          <button
            type="button"
            onClick={() => setSelectedLevel('All')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              selectedLevel === 'All'
                ? 'bg-[#171715] text-[#FFFFFF] border-[#171715]'
                : 'bg-[#FFFFFF] text-[#62605B] border-[#E5E3DC] hover:text-[#171715]'
            }`}
          >
            All ({levelCounts.All})
          </button>
          {KNOWLEDGE_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setSelectedLevel(level)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                selectedLevel === level
                  ? 'bg-[#171715] text-[#FFFFFF] border-[#171715]'
                  : 'bg-[#FFFFFF] text-[#62605B] border-[#E5E3DC] hover:text-[#171715]'
              }`}
            >
              {level} ({levelCounts[level] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#62605B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search courses..."
              aria-label="Filter catalog courses"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] placeholder:text-[#62605B] focus:outline-none focus:border-[#165B3C]"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] cursor-pointer"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          {isStudent && (
            <select
              value={enrollmentFilter}
              onChange={(e) =>
                setEnrollmentFilter(e.target.value as 'all' | 'enrolled' | 'not_enrolled' | 'completed')
              }
              aria-label="Filter by enrollment status"
              className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] cursor-pointer"
            >
              <option value="all">Enrollment: Any</option>
              <option value="enrolled">Enrolled</option>
              <option value="not_enrolled">Not Enrolled</option>
              <option value="completed">Completed</option>
            </select>
          )}
        </div>
      </div>

      {/* Editorial Painterly Course Gallery Grid */}
      {filtered.length === 0 ? (
        <div className="border border-[#E5E3DC] rounded-lg bg-[#FAF9F6] p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#171715]">No courses match the active filters.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedLevel('All');
              setSelectedCategory('All');
              setEnrollmentFilter('all');
              setLocalSearch('');
            }}
            className="text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((course) => {
            const enrollment = enrollmentByCourse.get(course.id);
            const submission = mySubmissionByCourse.get(course.id);
            const lessonTotal = lessonsByCourse[course.id]?.length ?? course.lessonCount;
            const threadCount = threadCountByCourse.get(course.id) ?? 0;
            const isOwnedByMe =
              effectiveRole === 'admin' ||
              (effectiveRole === 'teacher' && course.instructorId === currentUser.uid);

            return (
              <article
                key={course.id}
                className="group flex flex-col border border-[#E5E3DC] rounded-xl overflow-hidden bg-[#FFFFFF] hover:border-[#CFCBC0] hover:shadow-[0_6px_24px_rgba(23,23,21,0.06)] transition-all duration-200"
              >
                {/* Full-Bleed Painterly Course Artwork */}
                <button
                  type="button"
                  onClick={() => onOpenCourse(course.id)}
                  className="block w-full text-left cursor-pointer focus:outline-none"
                  aria-label={`Open ${course.title}`}
                >
                  <CourseThumbnail
                    courseId={course.id}
                    title={course.title}
                    thumbnailUrl={course.thumbnailUrl}
                    className="aspect-[16/10] w-full"
                    topKicker={`${course.level} · ${course.category}`}
                    bottomCaption={course.subtitle}
                  />
                </button>

                {/* Crisp Editorial Metadata & Actions */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#62605B] tabular-nums">
                      <span>{lessonTotal} lessons</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.estimatedHours} hours</span>
                      <span aria-hidden="true">·</span>
                      <span>c/{course.slug}</span>
                      {course.featured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-700 font-medium">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> Featured
                          </span>
                        </>
                      )}
                      {effectiveRole === 'teacher' && course.instructorId === currentUser.uid && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#165B3C] font-medium">Your Course</span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id)}
                        className="text-left cursor-pointer"
                      >
                        <h2 className="font-display text-[18px] leading-snug font-semibold text-[#171715] group-hover:text-[#165B3C] transition-colors">
                          {course.title}
                        </h2>
                      </button>
                      {submission && (
                        <KaggleTierBadge
                          tier={submission.tier}
                          scorePercent={submission.scorePercent}
                          size="xs"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#62605B] tabular-nums">
                      <span>{course.instructorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.enrolledCount} enrolled</span>
                      {threadCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {threadCount} {threadCount === 1 ? 'discussion' : 'discussions'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Footer: Progress & Strictly Role-Separated Actions */}
                  <div className="pt-3 border-t border-[#E5E3DC] space-y-3">
                    {isStudent && enrollment && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span
                            className={
                              enrollment.status === 'completed'
                                ? 'text-[#165B3C] font-medium'
                                : 'text-[#62605B]'
                            }
                          >
                            {enrollment.status === 'completed' ? 'Completed' : 'In progress'}
                          </span>
                          <span className="font-medium text-[#171715]">
                            {enrollment.progressPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-[#E5E3DC] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#165B3C] transition-all duration-300"
                            style={{ width: `${enrollment.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      {isStudent ? (
                        enrollment ? (
                          <button
                            type="button"
                            onClick={() => onOpenCourse(course.id)}
                            className="px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#171715] hover:bg-[#2F2F2B] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
                          >
                            Continue
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenCourse(course.id)}
                              className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
                            >
                              Overview
                            </button>
                            <button
                              type="button"
                              disabled={enrollingId === course.id}
                              onClick={async () => {
                                setEnrollingId(course.id);
                                try {
                                  await enrollInCourse(course.id);
                                } finally {
                                  setEnrollingId(null);
                                }
                              }}
                              className="px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
                            >
                              {enrollingId === course.id ? 'Enrolling...' : 'Enroll'}
                            </button>
                          </>
                        )
                      ) : (
                        <>
                          {isOwnedByMe && (
                            <button
                              type="button"
                              onClick={() => onEditCourse(course)}
                              className="px-2.5 py-1.5 text-xs font-medium text-[#62605B] hover:text-[#171715] border border-[#E5E3DC] rounded-md bg-[#FFFFFF] active:scale-[0.98] cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenCourse(course.id)}
                            className="px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#171715] hover:bg-[#2F2F2B] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
                          >
                            {isOwnedByMe ? 'Manage Course' : 'Instructor Preview'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
