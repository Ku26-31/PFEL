import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Edit3,
  Mail,
  MessageSquare,
  Plus,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PROFILE_BANNER_IMAGE, READY_TEST_ACCOUNTS } from '../data/seedData';
import type { UserRole } from '../types/kagglearn';
import { AnimatedNumber, KaggleTierBadge } from './KaggleTierBadge';
import { CourseThumbnail } from './CourseThumbnail';

interface ProfileViewsProps {
  onOpenCourse: (courseId: string) => void;
  onCreateCourse: () => void;
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'AH'
  );
}

function formatJoinedDate(timestamp?: number): string {
  if (!timestamp) return 'Member';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return 'Member';
  return `Joined ${d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
}

export function ProfileViews({ onOpenCourse, onCreateCourse }: ProfileViewsProps) {
  const {
    currentUser,
    effectiveRole,
    courses,
    enrollments,
    quizSubmissions,
    posts,
    replies,
    presenceLogs,
    allUsers,
    updateOwnProfile,
    updateUserRole,
    switchToTestAccount,
    openAuthGate,
  } = usePlatform();

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [headline, setHeadline] = useState(currentUser.headline);
  const [department, setDepartment] = useState(currentUser.department);
  const [bio, setBio] = useState(currentUser.bio);
  const [saving, setSaving] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  useEffect(() => {
    setDisplayName(currentUser.displayName);
    setHeadline(currentUser.headline);
    setDepartment(currentUser.department);
    setBio(currentUser.bio);
    setEditing(false);
    setAvatarFailed(false);
  }, [currentUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) return;
    setSaving(true);
    try {
      await updateOwnProfile({ displayName, headline, department, bio });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const completedCourses = enrollments.filter((e) => e.status === 'completed');
  const completedLessons = enrollments.reduce((sum, e) => sum + e.completedLessonIds.length, 0);
  const personalMinutes = presenceLogs
    .filter((p) => p.userId === currentUser.uid)
    .reduce((sum, p) => sum + p.minutes, 0);
  const totalPlatformHours = Math.round(
    presenceLogs.reduce((sum, p) => sum + p.minutes, 0) / 60,
  );
  const myPosts = useMemo(
    () =>
      posts
        .filter((p) => p.authorId === currentUser.uid)
        .sort((a, b) => b.createdAt - a.createdAt),
    [posts, currentUser.uid],
  );
  const taughtCourses = useMemo(
    () => courses.filter((c) => c.instructorId === currentUser.uid),
    [courses, currentUser.uid],
  );
  const taughtStudentTotal = useMemo(
    () => taughtCourses.reduce((sum, c) => sum + c.enrolledCount, 0),
    [taughtCourses],
  );
  const verifiedInstructorAnswers = useMemo(
    () => replies.filter((r) => r.authorId === currentUser.uid && r.isVerifiedAnswer).length,
    [replies, currentUser.uid],
  );
  const myBadges = useMemo(
    () => quizSubmissions.filter((s) => s.userId === currentUser.uid),
    [quizSubmissions, currentUser.uid],
  );

  const enrolledCourseItems = useMemo(
    () =>
      enrollments
        .map((enrollment) => {
          const course = courses.find((c) => c.id === enrollment.courseId);
          if (!course) return null;
          const badge = myBadges.find((b) => b.courseId === course.id);
          return { course, enrollment, badge };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [enrollments, courses, myBadges],
  );

  const achievements = [
    {
      label: 'First Course Enrolled',
      unlocked: enrollments.length > 0,
      progress: enrollments.length > 0 ? 100 : 0,
      detail: `${enrollments.length} active enrollment${enrollments.length === 1 ? '' : 's'}`,
    },
    {
      label: 'Graded Quiz Earned',
      unlocked: myBadges.length > 0,
      progress: myBadges.length > 0 ? 100 : 0,
      detail: `${myBadges.length} proficiency badge${myBadges.length === 1 ? '' : 's'}`,
    },
    {
      label: '5+ Lessons Completed',
      unlocked: completedLessons >= 5,
      progress: Math.min(100, Math.round((completedLessons / 5) * 100)),
      detail: `${completedLessons} of 5 completed`,
    },
    {
      label: 'Discussion Contributor',
      unlocked: myPosts.length > 0,
      progress: myPosts.length > 0 ? 100 : 0,
      detail: `${myPosts.length} thread${myPosts.length === 1 ? '' : 's'} started`,
    },
  ];

  const metrics =
    effectiveRole === 'teacher'
      ? [
          { label: 'Authored Courses', value: taughtCourses.length },
          { label: 'Enrolled Learners', value: taughtStudentTotal },
          { label: 'Verified Answers', value: verifiedInstructorAnswers },
          { label: 'Discussions Started', value: myPosts.length },
        ]
      : effectiveRole === 'admin'
        ? [
            { label: 'Registered Users', value: allUsers.length },
            { label: 'Published Courses', value: courses.length },
            { label: 'Forum Discussions', value: posts.length },
            { label: 'Platform Study Hours', value: totalPlatformHours, suffix: 'h' },
          ]
        : [
            { label: 'Enrolled Courses', value: enrollments.length },
            { label: 'Lessons Completed', value: completedLessons },
            { label: 'Tier Badges Earned', value: myBadges.length },
            { label: 'Study Time Logged', value: personalMinutes, suffix: 'm' },
          ];

  const roleDisplayTitle =
    effectiveRole === 'teacher'
      ? 'Faculty Instructor'
      : effectiveRole === 'admin'
        ? 'Platform Administrator'
        : 'Student Member';

  const initials = getInitials(currentUser.displayName);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Editorial Profile Cover & Identity Card */}
      <section className="rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] overflow-hidden shadow-[0_1px_3px_rgba(23,23,21,0.04)]">
        {/* Painterly Landscape Banner */}
        <div className="relative h-36 sm:h-44 overflow-hidden bg-[#ECEAE2]">
          {!bannerFailed ? (
            <img
              src={PROFILE_BANNER_IMAGE}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-full object-cover object-center scale-[1.16]"
            />
          ) : (
            <div className="w-full h-full bg-[#165B3C]" />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/35"
          />
          <div className="absolute top-3.5 left-5 right-5 flex items-center justify-between text-[11px] font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
            <span>{roleDisplayTitle}</span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3 h-3" />
              {formatJoinedDate(currentUser.createdAt)}
            </span>
          </div>
        </div>

        {/* Identity Row + Bio */}
        <div className="px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 sm:-mt-12 relative z-10">
            <div className="flex items-end gap-4">
              {currentUser.photoURL && !avatarFailed ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-20 h-20 sm:w-22 sm:h-22 rounded-full object-cover ring-4 ring-[#FFFFFF] border border-[#E5E3DC] shadow-sm bg-[#FFFFFF] shrink-0"
                />
              ) : (
                <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-full bg-[#165B3C] text-[#FAF9F6] font-display text-2xl font-semibold flex items-center justify-center ring-4 ring-[#FFFFFF] shadow-sm shrink-0">
                  {initials}
                </div>
              )}

              <div className="pt-11 sm:pt-13 space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#171715] leading-tight">
                    {currentUser.displayName}
                  </h1>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#EEF6F1] text-[#165B3C] capitalize">
                    {effectiveRole}
                  </span>
                </div>
                {currentUser.headline && (
                  <p className="text-sm text-[#171715]/85">{currentUser.headline}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pb-1">
              {effectiveRole === 'student' && (
                <button
                  type="button"
                  onClick={() => openAuthGate('enroll')}
                  className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md transition-colors cursor-pointer"
                >
                  Manage Enrollments
                </button>
              )}
              {(effectiveRole === 'teacher' || effectiveRole === 'admin') && (
                <button
                  type="button"
                  onClick={onCreateCourse}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] rounded-md transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Course</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#62605B]" />
                <span>{editing ? 'Cancel' : 'Edit Profile'}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#E5E3DC]/70 space-y-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#62605B]">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#165B3C]" />
                {currentUser.department || 'AH Academy'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#62605B]" />
                {currentUser.email}
              </span>
              {effectiveRole === 'student' && completedCourses.length > 0 && (
                <span className="text-[#165B3C] font-medium">
                  {completedCourses.length} completed{' '}
                  {completedCourses.length === 1 ? 'course' : 'courses'}
                </span>
              )}
            </div>
            {currentUser.bio && (
              <p className="text-xs text-[#62605B] max-w-3xl leading-relaxed">{currentUser.bio}</p>
            )}
          </div>

          {/* Inline Profile Editor */}
          {editing && (
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="mt-5 border border-[#E5E3DC] rounded-lg bg-[#FAF9F6] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-medium text-[#171715] mb-1">
                    Display name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prof-headline"
                    className="block text-xs font-medium text-[#171715] mb-1"
                  >
                    Headline
                  </label>
                  <input
                    id="prof-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
                  />
                </div>
                <div>
                  <label htmlFor="prof-dept" className="block text-xs font-medium text-[#171715] mb-1">
                    Department
                  </label>
                  <input
                    id="prof-dept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="prof-bio" className="block text-xs font-medium text-[#171715] mb-1">
                  Bio
                </label>
                <textarea
                  id="prof-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3 py-1.5 text-xs text-[#62605B] border border-[#E5E3DC] bg-[#FFFFFF] hover:bg-[#FAF9F6] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 rounded-md cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Role-Tailored Activity Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E3DC] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E5E3DC] bg-[#FFFFFF] overflow-hidden">
        {metrics.map((metric) => (
          <div key={metric.label} className="p-4 sm:p-5 space-y-1">
            <p className="text-[11px] font-medium text-[#62605B]">{metric.label}</p>
            <p className="font-display text-2xl font-semibold text-[#171715] tabular-nums">
              <AnimatedNumber value={metric.value} suffix={metric.suffix} />
            </p>
          </div>
        ))}
      </section>

      {/* Student Enrolled Course Shelf + Earned Tier Badges + Milestones */}
      {effectiveRole === 'student' && (
        <>
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#171715]">
                My Enrolled Courses
              </h2>
              <button
                type="button"
                onClick={() => openAuthGate('enroll')}
                className="text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer"
              >
                Update enrollments
              </button>
            </div>

            {enrolledCourseItems.length === 0 ? (
              <div className="border border-[#E5E3DC] rounded-xl bg-[#FAF9F6] p-6 text-xs text-[#62605B]">
                You are not enrolled in any courses yet. Choose courses from the catalog to start
                building your portfolio.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {enrolledCourseItems.map(({ course, enrollment, badge }) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => onOpenCourse(course.id)}
                    className="group text-left rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] overflow-hidden hover:-translate-y-0.5 hover:border-[#165B3C]/40 hover:shadow-[0_10px_28px_rgba(23,23,21,0.06)] transition-all flex flex-col cursor-pointer"
                  >
                    <CourseThumbnail
                      courseId={course.id}
                      title={course.title}
                      thumbnailUrl={course.thumbnailUrl}
                      topKicker={`${course.level} · ${course.category}`}
                      className="aspect-[16/9] w-full"
                    />
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-base font-semibold text-[#171715] group-hover:text-[#165B3C] transition-colors line-clamp-1">
                            {course.title}
                          </h3>
                          {badge && (
                            <KaggleTierBadge
                              tier={badge.tier}
                              scorePercent={badge.scorePercent}
                              size="xs"
                            />
                          )}
                        </div>
                        <p className="text-xs text-[#62605B] line-clamp-1">{course.subtitle}</p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-[#62605B] tabular-nums">
                          <span>
                            {enrollment.completedLessonIds.length} of {course.lessonCount} lessons
                          </span>
                          <span className="font-medium text-[#171715]">
                            {enrollment.progressPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#ECEAE2] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#165B3C] transition-all duration-300"
                            style={{ width: `${enrollment.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3.5">
            <h2 className="font-display text-lg font-semibold text-[#171715]">
              Earned Proficiency Tier Badges
            </h2>
            {myBadges.length === 0 ? (
              <div className="border border-[#E5E3DC] rounded-xl bg-[#FAF9F6] p-5 text-xs text-[#62605B]">
                Complete a single-attempt course quiz to earn your first permanent proficiency
                badge.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {myBadges.map((sub) => {
                  const course = courses.find((c) => c.id === sub.courseId);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onOpenCourse(sub.courseId)}
                      className="group text-left p-3.5 border border-[#E5E3DC] rounded-xl bg-[#FFFFFF] hover:-translate-y-0.5 hover:shadow-sm transition-all flex items-center justify-between gap-3.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CourseThumbnail
                          courseId={sub.courseId}
                          title={course?.title || sub.courseId}
                          thumbnailUrl={course?.thumbnailUrl}
                          interactive={false}
                          className="w-14 h-10 rounded-md shrink-0"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold text-[#171715] group-hover:text-[#165B3C] truncate transition-colors">
                            {course?.title || sub.courseId}
                          </p>
                          <p className="text-xs text-[#62605B] tabular-nums">
                            Score:{' '}
                            <strong className="font-mono text-[#171715]">{sub.scorePercent}%</strong>{' '}
                            ({sub.correctCount}/{sub.totalQuestions} correct)
                          </p>
                        </div>
                      </div>
                      <KaggleTierBadge
                        tier={sub.tier}
                        scorePercent={sub.scorePercent}
                        size="sm"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3.5">
            <h2 className="font-display text-lg font-semibold text-[#171715]">
              Learning Milestones
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#E5E3DC] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E5E3DC] bg-[#FFFFFF] overflow-hidden">
              {achievements.map((item) => (
                <div key={item.label} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#171715]">{item.label}</span>
                    {item.unlocked ? (
                      <span className="w-5 h-5 rounded-full bg-[#EEF6F1] text-[#165B3C] flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-[#62605B] tabular-nums">
                        {item.progress}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#62605B] tabular-nums">{item.detail}</p>
                  <div className="h-1 w-full rounded-full bg-[#ECEAE2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#165B3C] transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Teacher Visual Authored Course Shelf */}
      {effectiveRole === 'teacher' && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#171715]">Authored Courses</h2>
            <button
              type="button"
              onClick={onCreateCourse}
              className="text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer"
            >
              + New Course
            </button>
          </div>
          {taughtCourses.length === 0 ? (
            <div className="border border-[#E5E3DC] rounded-xl bg-[#FAF9F6] p-5 text-xs text-[#62605B]">
              No courses authored under this account yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {taughtCourses.map((c) => (
                <div
                  key={c.id}
                  className="group rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] overflow-hidden hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(23,23,21,0.06)] transition-all flex flex-col"
                >
                  <CourseThumbnail
                    courseId={c.id}
                    title={c.title}
                    thumbnailUrl={c.thumbnailUrl}
                    topKicker={`${c.level} · ${c.category}`}
                    className="aspect-[16/9] w-full"
                  />
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-[#171715] truncate">
                        {c.title}
                      </p>
                      <p className="text-xs text-[#62605B] tabular-nums mt-0.5">
                        {c.lessonCount} lessons · {c.enrolledCount} enrolled
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(c.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#171715] border border-[#E5E3DC] hover:bg-[#FAF9F6] rounded-md shrink-0 cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Recent Forum Contributions (All Roles) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#171715]">
            Recent Forum Contributions
          </h2>
          <span className="text-xs text-[#62605B] tabular-nums">
            {myPosts.length} {myPosts.length === 1 ? 'thread' : 'threads'}
          </span>
        </div>
        {myPosts.length === 0 ? (
          <div className="border border-[#E5E3DC] rounded-xl bg-[#FAF9F6] p-5 text-xs text-[#62605B]">
            No forum threads authored yet. Join a course discussion to ask questions or share notes.
          </div>
        ) : (
          <div className="border border-[#E5E3DC] rounded-xl divide-y divide-[#E5E3DC] bg-[#FFFFFF] overflow-hidden">
            {myPosts.slice(0, 4).map((post) => {
              const course = courses.find((c) => c.id === post.courseId);
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onOpenCourse(post.courseId)}
                  className="w-full text-left p-4 hover:bg-[#FAF9F6] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-medium text-[#165B3C]">
                        c/{course?.slug || post.courseId}
                      </span>
                      <span className="text-[#62605B]">·</span>
                      <span className="text-[#62605B] inline-flex items-center gap-1 tabular-nums">
                        <MessageSquare className="w-3 h-3" />
                        {post.replyCount} {post.replyCount === 1 ? 'reply' : 'replies'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#171715] truncate">{post.title}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#62605B] shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Admin Quick Role Management */}
      {effectiveRole === 'admin' && allUsers.length > 0 && (
        <section className="space-y-3.5">
          <h2 className="font-display text-lg font-semibold text-[#171715]">
            Quick Role Management
          </h2>
          <div className="border border-[#E5E3DC] rounded-xl overflow-x-auto bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-[#E5E3DC] text-[#62605B]">
                  <th className="py-2.5 px-4 font-medium">Name</th>
                  <th className="py-2.5 px-4 font-medium">Email</th>
                  <th className="py-2.5 px-4 font-medium text-right">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DC]">
                {allUsers.map((u) => {
                  const isSelf = u.uid === currentUser.uid;
                  return (
                    <tr key={u.uid} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-2.5 px-4 font-medium text-[#171715]">
                        {u.displayName}
                        {isSelf && (
                          <span className="ml-1.5 text-[11px] font-normal text-[#165B3C]">
                            (You)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-[#62605B]">{u.email}</td>
                      <td className="py-2.5 px-4 text-right">
                        <select
                          aria-label={`Set role for ${u.displayName}`}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => void updateUserRole(u.uid, e.target.value as UserRole)}
                          className="px-2 py-1 text-xs border border-[#E5E3DC] rounded-md bg-[#FFFFFF] text-[#171715] disabled:opacity-50"
                        >
                          <option value="student">student</option>
                          <option value="teacher">teacher</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Ready Test Accounts Quick Switcher */}
      <section className="space-y-3.5 border-t border-[#E5E3DC] pt-6">
        <h2 className="font-display text-lg font-semibold text-[#171715]">
          Switch Ready Test Account
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {READY_TEST_ACCOUNTS.map((acct) => {
            const active = currentUser.uid === acct.uid;
            return (
              <button
                key={acct.uid}
                type="button"
                onClick={() => void switchToTestAccount(acct.uid)}
                className={`text-left p-3.5 rounded-xl border transition-all hover:-translate-y-0.5 cursor-pointer ${
                  active
                    ? 'bg-[#EEF6F1] border-[#165B3C]'
                    : 'bg-[#FFFFFF] border-[#E5E3DC] hover:bg-[#FAF9F6]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-8 h-8 rounded-full font-display text-xs font-semibold flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#165B3C] text-[#FAF9F6]'
                        : 'bg-[#FAF9F6] border border-[#E5E3DC] text-[#171715]'
                    }`}
                  >
                    {getInitials(acct.user.displayName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#171715] truncate">
                      {acct.user.displayName}
                    </p>
                    <p className="text-[11px] text-[#165B3C] capitalize">{acct.user.role}</p>
                  </div>
                </div>
                <p className="text-[11px] text-[#62605B] truncate mt-2">{acct.user.email}</p>
                <p className="text-[11px] text-[#62605B] mt-0.5">
                  {active ? 'Currently active' : acct.label}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
