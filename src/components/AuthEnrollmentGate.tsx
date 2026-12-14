import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, LogIn } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { READY_TEST_ACCOUNTS } from '../data/seedData';
import type { KnowledgeLevel, UserRole } from '../types/kagglearn';
import { BrandLogo } from './BrandLogo';
import { CourseThumbnail } from './CourseThumbnail';

export function AuthEnrollmentGate() {
  const {
    gatePhase,
    loadingData,
    isAuthenticated,
    activeTestAccountUid,
    currentUser,
    previewCourses,
    enrollments,
    signInWithGoogle,
    selectTestAccountForOnboarding,
    completeOnboarding,
    enterWorkspaceDirectly,
    openAuthGate,
  } = usePlatform();

  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [headline, setHeadline] = useState(currentUser.headline);
  const [selectedRole, setSelectedRole] = useState<UserRole>(currentUser.role);
  const [levelFilter, setLevelFilter] = useState<'All' | KnowledgeLevel>('All');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  useEffect(() => {
    setDisplayName(currentUser.displayName);
    setHeadline(currentUser.headline);
    setSelectedRole(currentUser.role);
  }, [currentUser]);

  const effectiveSetupRole =
    isAuthenticated && !activeTestAccountUid && currentUser.role !== 'admin'
      ? selectedRole
      : currentUser.role;

  useEffect(() => {
    if (gatePhase === 'enroll') {
      if (effectiveSetupRole !== 'student') {
        setSelectedCourseIds([]);
        return;
      }
      const existing = enrollments.map((e) => e.courseId);
      setSelectedCourseIds(
        existing.length > 0
          ? existing
          : previewCourses.length > 0
            ? [previewCourses[0].id]
            : [],
      );
    }
  }, [gatePhase, enrollments, effectiveSetupRole, previewCourses]);

  const toggleCourse = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    );
  };

  const filteredPreview =
    levelFilter === 'All'
      ? previewCourses
      : previewCourses.filter((c) => c.level === levelFilter);

  const canSelectRole = isAuthenticated && !activeTestAccountUid && currentUser.role !== 'admin';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171715] flex flex-col">
      {/* Crisp Editorial Top Bar */}
      <header className="h-14 border-b border-[#E5E3DC] px-6 flex items-center justify-between bg-[#FFFFFF]">
        <BrandLogo size="md" />
        <div className="flex items-center gap-4 text-xs text-[#62605B]">
          <span className={gatePhase === 'auth' ? 'font-semibold text-[#171715]' : ''}>
            1. Sign in
          </span>
          <span aria-hidden="true" className="text-[#D4D1C7]">
            /
          </span>
          <span className={gatePhase === 'enroll' ? 'font-semibold text-[#171715]' : ''}>
            2. {effectiveSetupRole === 'student' ? 'Enrollment' : 'Workspace Setup'}
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-6 py-8 sm:py-10">
        {gatePhase === 'auth' ? (
          <div className="w-full max-w-5xl space-y-8">
            {/* Restrained Editorial Header Card */}
            <section className="border border-[#E5E3DC] rounded-md bg-[#FAF9F6] px-6 sm:px-8 py-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-[#62605B]">
                  Technical Learning &amp; Research Platform
                </p>
                <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-[#171715] leading-[1.18]">
                  Structured technical learning, built for real cohorts.
                </h1>
                <p className="text-sm text-[#62605B] leading-relaxed">
                  Dedicated student hubs, instructor authoring studios, single-attempt graded
                  quizzes with proficiency tiers, and gated course forums.
                </p>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  disabled={loadingData}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loadingData ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left column: Ready Test Accounts by Actor Role */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-base font-semibold text-[#171715]">
                    Test Accounts by Role
                  </h2>
                  <span className="text-xs text-[#62605B]">Pre-seeded relational accounts</span>
                </div>

                <div className="border border-[#E5E3DC] rounded-md divide-y divide-[#E5E3DC] bg-[#FFFFFF]">
                  {READY_TEST_ACCOUNTS.map((acct) => (
                    <div
                      key={acct.uid}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F6] transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold text-[#171715]">
                            {acct.user.displayName}
                          </span>
                          <span aria-hidden="true" className="text-[#D4D1C7]">
                            ·
                          </span>
                          <span className="text-xs font-medium text-[#165B3C]">{acct.label}</span>
                        </div>
                        <p className="text-xs text-[#62605B]">{acct.user.email}</p>
                        <p className="text-xs text-[#62605B]">{acct.summary}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={loadingData}
                          onClick={() => void selectTestAccountForOnboarding(acct.uid, false)}
                          className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:border-[#165B3C]/40 hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer disabled:opacity-50 transition-colors"
                        >
                          Continue as {acct.user.role}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right column: Compact Curriculum Preview */}
              <aside className="lg:col-span-5 border border-[#E5E3DC] rounded-md bg-[#FAF9F6] p-5 space-y-4 h-fit">
                <div className="space-y-1">
                  <h2 className="font-display text-base font-semibold text-[#171715]">
                    Available Courses
                  </h2>
                  <p className="text-xs text-[#62605B]">
                    {previewCourses.length} courses across Beginner, Intermediate, Advanced, and All
                    Levels.
                  </p>
                </div>

                <ul className="divide-y divide-[#E5E3DC] border-t border-[#E5E3DC]">
                  {previewCourses.map((course) => (
                    <li key={course.id} className="py-3 flex items-center gap-3">
                      <CourseThumbnail
                        courseId={course.id}
                        title={course.title}
                        thumbnailUrl={course.thumbnailUrl}
                        className="w-14 h-11 rounded-md border border-[#E5E3DC] shrink-0"
                        interactive={false}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-medium text-[#171715] leading-snug">{course.title}</p>
                        <p className="text-xs text-[#62605B] tabular-nums">
                          {course.level} · {course.lessonCount} lessons · {course.estimatedHours}h ·{' '}
                          {course.instructorName}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </div>
        ) : (
          /* Step 2: Role-Specific Setup / Student Enrollment Phase */
          <div className="w-full max-w-4xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E3DC] pb-4">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => openAuthGate('auth')}
                  className="inline-flex items-center gap-1 text-xs text-[#62605B] hover:text-[#171715] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Switch account
                </button>
                <h1 className="font-display text-2xl font-semibold text-[#171715]">
                  {effectiveSetupRole === 'student'
                    ? 'Select courses to enroll'
                    : effectiveSetupRole === 'teacher'
                      ? 'Instructor Studio Setup'
                      : 'Admin Control Center Setup'}
                </h1>
                <p className="text-sm text-[#62605B]">
                  Signed in as{' '}
                  <span className="font-medium text-[#171715]">{currentUser.displayName}</span> (
                  {effectiveSetupRole})
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={enterWorkspaceDirectly}
                  className="px-3 py-2 text-xs font-medium text-[#62605B] hover:text-[#171715] border border-[#E5E3DC] rounded-md cursor-pointer"
                >
                  Skip for now
                </button>
                <button
                  type="button"
                  disabled={loadingData}
                  onClick={() =>
                    void completeOnboarding({
                      displayName,
                      headline,
                      role: canSelectRole ? selectedRole : undefined,
                      courseIds: effectiveSetupRole === 'student' ? selectedCourseIds : [],
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md cursor-pointer"
                >
                  <span>
                    {loadingData
                      ? 'Saving...'
                      : effectiveSetupRole === 'student'
                        ? `Enroll & Enter (${selectedCourseIds.length})`
                        : effectiveSetupRole === 'teacher'
                          ? 'Open Instructor Studio'
                          : 'Open Admin Console'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Profile & Role Confirmation Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#FAF9F6] border border-[#E5E3DC] rounded-md p-4">
              <div>
                <label htmlFor="onboard-name" className="block text-xs font-medium text-[#171715] mb-1">
                  Display name
                </label>
                <input
                  id="onboard-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C]"
                />
              </div>

              <div>
                <label htmlFor="onboard-headline" className="block text-xs font-medium text-[#171715] mb-1">
                  Headline
                </label>
                <input
                  id="onboard-headline"
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. M2 Data Science"
                  className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C]"
                />
              </div>

              <div>
                <label htmlFor="onboard-role" className="block text-xs font-medium text-[#171715] mb-1">
                  Account role
                </label>
                {canSelectRole ? (
                  <select
                    id="onboard-role"
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                    className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C]"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                ) : (
                  <div
                    id="onboard-role"
                    className="px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#62605B] capitalize"
                  >
                    {currentUser.role}
                  </div>
                )}
              </div>
            </div>

            {/* Strictly Student-Only Course Enrollment List */}
            {effectiveSetupRole === 'student' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-base font-semibold text-[#171715]">
                    Course Enrollment
                  </h2>

                  <div className="flex items-center gap-1" role="group" aria-label="Filter courses by level">
                    {(['All', 'Beginner', 'Intermediate', 'Advanced', 'All Levels'] as const).map(
                      (lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setLevelFilter(lvl)}
                          className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                            levelFilter === lvl
                              ? 'bg-[#171715] text-[#FFFFFF] border-[#171715]'
                              : 'bg-[#FFFFFF] text-[#62605B] border-[#E5E3DC] hover:text-[#171715]'
                          }`}
                        >
                          {lvl}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="border border-[#E5E3DC] rounded-md divide-y divide-[#E5E3DC] bg-[#FFFFFF]">
                  {filteredPreview.map((course) => {
                    const isSelected = selectedCourseIds.includes(course.id);
                    const alreadyEnrolled = enrollments.some((e) => e.courseId === course.id);
                    return (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => toggleCourse(course.id)}
                        className={`w-full text-left p-4 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#EEF6F1]/70' : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#165B3C] border-[#165B3C] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] border-[#CFCBC0]'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </span>
                          <CourseThumbnail
                            courseId={course.id}
                            title={course.title}
                            thumbnailUrl={course.thumbnailUrl}
                            className="w-16 h-12 rounded-md border border-[#E5E3DC] shrink-0 hidden sm:block"
                            interactive={false}
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#171715]">
                                {course.title}
                              </span>
                              {alreadyEnrolled && (
                                <span className="text-xs font-medium text-[#165B3C]">
                                  Already enrolled
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#62605B]">{course.subtitle}</p>
                            <p className="text-xs text-[#62605B] tabular-nums">
                              {course.level} · {course.category} · {course.lessonCount} lessons ·{' '}
                              {course.estimatedHours}h · {course.instructorName}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="border border-[#E5E3DC] rounded-md bg-[#FAF9F6] p-5 space-y-2">
                <h2 className="text-sm font-semibold text-[#171715]">
                  {effectiveSetupRole === 'teacher'
                    ? 'Instructor Permissions Ready'
                    : 'Administrator Permissions Ready'}
                </h2>
                <p className="text-xs text-[#62605B] leading-relaxed">
                  {effectiveSetupRole === 'teacher'
                    ? 'Instructor accounts use the dedicated Instructor Studio to author courses, manage lessons and local file uploads, inspect student gradebooks & proficiency badges, and moderate their own course forums. Student enrollment and quiz-taking are disabled for faculty accounts.'
                    : 'Admin accounts use the dedicated Admin Control Center for global user & role governance, account suspension, catalog lifecycle controls, global forum moderation, and platform-wide activity analytics.'}
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
