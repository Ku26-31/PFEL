import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Shield,
  Sliders,
  User,
  Users,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { AuthEnrollmentGate } from './components/AuthEnrollmentGate';
import { BrandLogo } from './components/BrandLogo';
import { CourseThumbnail } from './components/CourseThumbnail';
import { RoleDashboardView } from './components/RoleDashboardView';
import { TeacherStudioView, type TeacherStudioTab } from './components/TeacherStudioView';
import { AdminControlCenterView, type AdminConsoleTab } from './components/AdminControlCenterView';
import { CourseCatalogView } from './components/CourseCatalogView';
import { CourseWorkspaceView, type CourseWorkspaceTab } from './components/CourseWorkspaceView';
import { PresenceHeatmapView } from './components/PresenceHeatmapView';
import { ProfileViews } from './components/ProfileViews';
import { CourseEditorModal } from './components/CourseEditorModal';
import { TestAccountsModal } from './components/TestAccountsModal';
import type { Course } from './types/kagglearn';

type MainSection =
  // Student routes
  | 'dashboard'
  | 'catalog'
  | 'forums'
  | 'heatmap'
  // Teacher routes
  | 'teacher-overview'
  | 'teacher-courses'
  | 'teacher-gradebook'
  | 'teacher-presence'
  | 'teacher-triage'
  // Admin routes
  | 'admin-overview'
  | 'admin-users'
  | 'admin-catalog'
  | 'admin-moderation'
  // Shared
  | 'profile';

function defaultSectionForRole(role: 'student' | 'teacher' | 'admin'): MainSection {
  if (role === 'teacher') return 'teacher-overview';
  if (role === 'admin') return 'admin-overview';
  return 'dashboard';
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

function AcademyShell() {
  const {
    gatePhase,
    loadingData,
    currentUser,
    effectiveRole,
    courses,
    enrollments,
    quizSubmissions,
    posts,
    hasForumAccess,
    toast,
    dismissToast,
    signOutUser,
    openAuthGate,
  } = usePlatform();

  const [section, setSection] = useState<MainSection>(() => defaultSectionForRole(effectiveRole));
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<CourseWorkspaceTab>('overview');
  const [workspaceInitialLessonId, setWorkspaceInitialLessonId] = useState<string | undefined>(
    undefined,
  );
  const [globalSearch, setGlobalSearch] = useState('');
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [courseModalState, setCourseModalState] = useState<Course | null | undefined>(undefined);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Reset to the role's dedicated home workspace whenever the active user/role changes
  useEffect(() => {
    setSelectedCourseId(null);
    setSection(defaultSectionForRole(effectiveRole));
    setProfileMenuOpen(false);
    setAvatarFailed(false);
  }, [currentUser.uid, effectiveRole]);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  const activeCourse = useMemo(
    () => (selectedCourseId ? courses.find((c) => c.id === selectedCourseId) || null : null),
    [courses, selectedCourseId],
  );

  // Accessible course forums for the sidebar (strictly role-scoped!)
  const sidebarForumCourses = useMemo(
    () => courses.filter((c) => hasForumAccess(c.id)),
    [courses, hasForumAccess],
  );

  const profileQuickSummary = useMemo(() => {
    if (effectiveRole === 'teacher') {
      const taught = courses.filter((c) => c.instructorId === currentUser.uid).length;
      return `Instructor · ${taught} ${taught === 1 ? 'course' : 'courses'}`;
    }
    if (effectiveRole === 'admin') {
      return `Administrator · ${courses.length} courses`;
    }
    const badgeCount = quizSubmissions.filter((s) => s.userId === currentUser.uid).length;
    return `${enrollments.length} ${enrollments.length === 1 ? 'course' : 'courses'} · ${badgeCount} ${badgeCount === 1 ? 'badge' : 'badges'}`;
  }, [effectiveRole, courses, currentUser.uid, enrollments.length, quizSubmissions]);

  const roleLabel =
    effectiveRole === 'teacher'
      ? 'Instructor'
      : effectiveRole === 'admin'
        ? 'Administrator'
        : 'Student';

  const initials = getInitials(currentUser.displayName);

  // First-load Auth & Enrollment Phase
  if (gatePhase !== 'ready') {
    return (
      <>
        <AuthEnrollmentGate />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-2.5 rounded-md border text-xs font-medium flex items-center gap-3 shadow-sm ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : toast.type === 'success'
                  ? 'bg-[#EEF6F1] border-[#B7DFC7] text-[#14532D]'
                  : 'bg-[#FFFFFF] border-[#E5E3DC] text-[#171715]'
            }`}
          >
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-[#62605B] hover:text-[#171715] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </>
    );
  }

  const openCourseWorkspace = (
    courseId: string,
    tab: CourseWorkspaceTab = 'overview',
    lessonId?: string,
  ) => {
    setSelectedCourseId(courseId);
    setWorkspaceInitialTab(tab);
    setWorkspaceInitialLessonId(lessonId);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  const navigateSection = (target: MainSection) => {
    setSelectedCourseId(null);
    setSection(target);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  // Distinct Navigation Rails Per Role — No Student Flow on Teacher or Admin!
  const navItems: {
    id: MainSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] =
    effectiveRole === 'teacher'
      ? [
          { id: 'teacher-overview', label: 'My Courses', icon: LayoutDashboard },
          { id: 'teacher-courses', label: 'Lesson Builder', icon: FolderKanban },
          { id: 'teacher-gradebook', label: 'Gradebook', icon: ClipboardCheck },
          { id: 'teacher-presence', label: 'Presence Inspector', icon: Activity },
          { id: 'teacher-triage', label: 'Q&A Triage', icon: MessageSquare },
          { id: 'catalog', label: 'All Courses', icon: BookOpen },
          { id: 'profile', label: 'Profile', icon: User },
        ]
      : effectiveRole === 'admin'
        ? [
            { id: 'admin-overview', label: 'Platform Overview', icon: LayoutDashboard },
            { id: 'admin-users', label: 'User Governance', icon: Users },
            { id: 'admin-catalog', label: 'Catalog Control', icon: Sliders },
            { id: 'admin-moderation', label: 'Forum Moderation', icon: Shield },
            { id: 'catalog', label: 'Course Directory', icon: BookOpen },
            { id: 'profile', label: 'Profile', icon: User },
          ]
        : [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'catalog', label: 'Courses', icon: BookOpen },
            { id: 'forums', label: 'Course Forums', icon: MessageSquare },
            { id: 'heatmap', label: 'Study Activity', icon: Activity },
            { id: 'profile', label: 'Profile', icon: User },
          ];

  const teacherTabFromSection = (s: MainSection): TeacherStudioTab => {
    if (s === 'teacher-courses') return 'courses';
    if (s === 'teacher-gradebook') return 'gradebook';
    if (s === 'teacher-presence') return 'presence';
    if (s === 'teacher-triage') return 'triage';
    return 'overview';
  };

  const adminTabFromSection = (s: MainSection): AdminConsoleTab => {
    if (s === 'admin-users') return 'users';
    if (s === 'admin-catalog') return 'catalog';
    if (s === 'admin-moderation') return 'moderation';
    return 'overview';
  };

  const isTeacherSection = section.startsWith('teacher-');
  const isAdminSection = section.startsWith('admin-');

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171715] flex flex-col">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[#FFFFFF] border-b border-[#E5E3DC] px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-1.5 -ml-1 text-[#62605B] hover:text-[#171715] rounded-md hover:bg-[#FAF9F6] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => navigateSection(defaultSectionForRole(effectiveRole))}
            className="cursor-pointer focus:outline-none"
          >
            <BrandLogo size="md" />
          </button>

          <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E5E3DC] text-[#62605B]">
            {effectiveRole === 'teacher'
              ? 'Instructor Studio'
              : effectiveRole === 'admin'
                ? 'Admin Console'
                : 'Student Hub'}
          </span>
        </div>

        {/* Center Search */}
        <div className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#62605B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (selectedCourseId) setSelectedCourseId(null);
                if (section !== 'catalog') setSection('catalog');
              }}
              placeholder="Search AH Academy courses..."
              aria-label="Search AH Academy courses"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E3DC] rounded-md text-[#171715] placeholder:text-[#62605B] focus:bg-[#FFFFFF] focus:outline-none focus:border-[#165B3C]"
            />
          </div>
        </div>

        {/* Right Profile & Account Area */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setAccountModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#62605B] hover:text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md whitespace-nowrap transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Switch Account</span>
          </button>

          {/* Interactive Profile Menu */}
          <div ref={profileMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label="Open profile menu"
              className={`inline-flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full border transition-all active:scale-[0.98] cursor-pointer ${
                profileMenuOpen || section === 'profile'
                  ? 'bg-[#FAF9F6] border-[#165B3C]/40 shadow-[0_1px_4px_rgba(23,23,21,0.06)]'
                  : 'bg-[#FFFFFF] border-[#E5E3DC] hover:bg-[#FAF9F6] hover:border-[#D4D1C7]'
              }`}
            >
              {currentUser.photoURL && !avatarFailed ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-7 h-7 rounded-full object-cover ring-1 ring-[#E5E3DC] shrink-0"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-[#165B3C] text-[#FAF9F6] font-display text-[11px] font-semibold flex items-center justify-center shrink-0 tracking-tight">
                  {initials}
                </span>
              )}

              <span className="hidden md:flex flex-col items-start text-left leading-none">
                <span className="text-xs font-semibold text-[#171715] max-w-[128px] truncate">
                  {currentUser.displayName}
                </span>
                <span className="text-[10px] font-medium text-[#165B3C] mt-0.5">
                  {roleLabel}
                </span>
              </span>

              <ChevronDown
                className={`w-3.5 h-3.5 text-[#62605B] transition-transform duration-150 ${
                  profileMenuOpen ? 'rotate-180 text-[#171715]' : ''
                }`}
              />
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 mt-2 w-72 rounded-xl bg-[#FFFFFF] border border-[#E5E3DC] shadow-[0_14px_34px_rgba(23,23,21,0.10)] overflow-hidden z-50"
              >
                {/* Identity Summary Header */}
                <div className="p-4 bg-[#FAF9F6] border-b border-[#E5E3DC] flex items-center gap-3">
                  {currentUser.photoURL && !avatarFailed ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-11 h-11 rounded-full object-cover ring-2 ring-[#FFFFFF] border border-[#E5E3DC] shrink-0"
                    />
                  ) : (
                    <span className="w-11 h-11 rounded-full bg-[#165B3C] text-[#FAF9F6] font-display text-sm font-semibold flex items-center justify-center ring-2 ring-[#FFFFFF] shrink-0">
                      {initials}
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#171715] truncate">
                      {currentUser.displayName}
                    </p>
                    <p className="text-[11px] text-[#62605B] truncate">{currentUser.email}</p>
                    <p className="text-[11px] font-medium text-[#165B3C] mt-1">
                      {profileQuickSummary}
                    </p>
                  </div>
                </div>

                {/* Menu Actions */}
                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigateSection('profile')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#171715] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-[#165B3C]" />
                    <span>View Profile & Achievements</span>
                  </button>

                  {effectiveRole === 'student' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        openAuthGate('enroll');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#171715] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 text-[#62605B]" />
                      <span>Manage Enrollments</span>
                    </button>
                  )}

                  {(effectiveRole === 'teacher' || effectiveRole === 'admin') && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setCourseModalState(null);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#171715] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#62605B]" />
                      <span>Create New Course</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setAccountModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#171715] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#62605B]" />
                    <span>Switch Test Account</span>
                  </button>
                </div>

                <div className="p-1.5 border-t border-[#E5E3DC]">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      void signOutUser();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#62605B] hover:text-red-700 hover:bg-red-50/70 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Collapsible Left Sidebar */}
        <aside
          className={`hidden lg:flex flex-col justify-between sticky top-[59px] h-[calc(100vh-59px)] overflow-y-auto bg-[#FAF9F6] border-r border-[#E5E3DC] transition-all duration-150 shrink-0 ${
            railCollapsed ? 'w-14' : 'w-56'
          }`}
        >
          <div className="p-2.5 space-y-4">
            <nav aria-label="Primary navigation" className="space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id && !activeCourse;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateSection(item.id)}
                    title={railCollapsed ? item.label : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] text-[#171715] border border-[#E5E3DC] shadow-[0_1px_2px_rgba(23,23,21,0.04)]'
                        : 'text-[#62605B] hover:text-[#171715] hover:bg-[#FFFFFF]/70'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#165B3C]' : ''}`} />
                    {!railCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </nav>

            {!railCollapsed && (
              <div className="pt-3 border-t border-[#E5E3DC] space-y-1">
                <p className="px-2.5 text-[11px] font-semibold text-[#62605B]">
                  {effectiveRole === 'teacher'
                    ? 'My Course Forums'
                    : effectiveRole === 'admin'
                      ? 'All Course Forums'
                      : 'My Enrolled Forums'}
                </p>
                {sidebarForumCourses.length === 0 ? (
                  <p className="px-2.5 py-1 text-[11px] text-[#62605B]">
                    {effectiveRole === 'student'
                      ? 'Enroll in a course to unlock its forum.'
                      : 'Create a course to open its forum.'}
                  </p>
                ) : (
                  sidebarForumCourses.slice(0, 6).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openCourseWorkspace(c.id, 'forum')}
                      className="w-full text-left px-2.5 py-1.5 text-xs text-[#62605B] hover:text-[#165B3C] hover:bg-[#FFFFFF]/80 rounded-md truncate cursor-pointer"
                    >
                      c/{c.slug}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="p-2.5 border-t border-[#E5E3DC]">
            <button
              type="button"
              onClick={() => setRailCollapsed((c) => !c)}
              aria-label={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-[#62605B] hover:text-[#171715] rounded-md hover:bg-[#FFFFFF] cursor-pointer"
            >
              {railCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <>
                  <ChevronLeft className="w-4 h-4" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="w-64 bg-[#FFFFFF] border-r border-[#E5E3DC] p-4 flex flex-col justify-between h-full">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-3">
                  <BrandLogo size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-1 text-[#62605B]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id && !activeCourse;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateSection(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium cursor-pointer ${
                          active ? 'bg-[#FAF9F6] text-[#171715]' : 'text-[#62605B]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#165B3C]' : ''}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-3 border-t border-[#E5E3DC] text-xs text-[#62605B]">
                {currentUser.displayName} ({effectiveRole})
              </div>
            </div>
            <button
              type="button"
              aria-label="Close overlay"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 bg-black/30"
            />
          </div>
        )}

        {/* Primary Content Canvas */}
        <main className="flex-1 min-w-0 p-5 sm:p-7 bg-[#FFFFFF]">
          {loadingData && courses.length === 0 ? (
            <div className="max-w-5xl mx-auto space-y-5" aria-busy="true">
              <div className="space-y-2 border-b border-[#E5E3DC] pb-4">
                <div className="h-6 w-56 skeleton-shimmer rounded" />
                <div className="h-3.5 w-72 skeleton-shimmer rounded" />
              </div>
              <div className="h-28 w-full skeleton-shimmer border border-[#E5E3DC] rounded-md" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="h-16 skeleton-shimmer border border-[#E5E3DC] rounded-md" />
                <div className="h-16 skeleton-shimmer border border-[#E5E3DC] rounded-md" />
                <div className="h-16 skeleton-shimmer border border-[#E5E3DC] rounded-md" />
                <div className="h-16 skeleton-shimmer border border-[#E5E3DC] rounded-md" />
              </div>
            </div>
          ) : activeCourse ? (
            <CourseWorkspaceView
              course={activeCourse}
              initialTab={workspaceInitialTab}
              initialLessonId={workspaceInitialLessonId}
              onBack={() => setSelectedCourseId(null)}
              onEditCourse={(c) => setCourseModalState(c)}
            />
          ) : effectiveRole === 'teacher' && isTeacherSection ? (
            <TeacherStudioView
              activeTab={teacherTabFromSection(section)}
              onChangeTab={(tab) => {
                const map: Record<TeacherStudioTab, MainSection> = {
                  overview: 'teacher-overview',
                  courses: 'teacher-courses',
                  gradebook: 'teacher-gradebook',
                  presence: 'teacher-presence',
                  triage: 'teacher-triage',
                };
                setSection(map[tab]);
              }}
              onOpenCourse={(id, tab, lessonId) => openCourseWorkspace(id, tab, lessonId)}
              onCreateCourse={() => setCourseModalState(null)}
              onEditCourse={(c) => setCourseModalState(c)}
            />
          ) : effectiveRole === 'admin' && isAdminSection ? (
            <AdminControlCenterView
              activeTab={adminTabFromSection(section)}
              onChangeTab={(tab) => {
                const map: Record<AdminConsoleTab, MainSection> = {
                  overview: 'admin-overview',
                  users: 'admin-users',
                  catalog: 'admin-catalog',
                  moderation: 'admin-moderation',
                };
                setSection(map[tab]);
              }}
              onOpenCourse={(id, tab, lessonId) => openCourseWorkspace(id, tab, lessonId)}
              onCreateCourse={() => setCourseModalState(null)}
              onEditCourse={(c) => setCourseModalState(c)}
            />
          ) : section === 'dashboard' && effectiveRole === 'student' ? (
            <RoleDashboardView
              onOpenCourse={(id, tab, lessonId) => openCourseWorkspace(id, tab, lessonId)}
              onNavigateCatalog={() => navigateSection('catalog')}
              onNavigateHeatmap={() => navigateSection('heatmap')}
            />
          ) : section === 'catalog' ? (
            <CourseCatalogView
              globalSearch={globalSearch}
              onOpenCourse={(id) => openCourseWorkspace(id, 'overview')}
              onCreateCourse={() => setCourseModalState(null)}
              onEditCourse={(c) => setCourseModalState(c)}
            />
          ) : section === 'forums' ? (
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="border-b border-[#E5E3DC] pb-4 space-y-1">
                <h1 className="font-display text-2xl font-semibold text-[#171715]">
                  Dedicated Course Forums
                </h1>
                <p className="text-xs text-[#62605B]">
                  Access requires course enrollment for students or course authorship for teachers.
                </p>
              </div>
              <div className="border border-[#E5E3DC] rounded-xl divide-y divide-[#E5E3DC] bg-[#FFFFFF] overflow-hidden">
                {courses.map((c) => {
                  const allowed = hasForumAccess(c.id);
                  const count = posts.filter((p) => p.courseId === c.id).length;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openCourseWorkspace(c.id, 'forum')}
                      className="group w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <CourseThumbnail
                          courseId={c.id}
                          title={c.title}
                          thumbnailUrl={c.thumbnailUrl}
                          className="w-16 h-11 rounded-md shrink-0"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-medium text-[#165B3C]">c/{c.slug}</p>
                            {!allowed && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#62605B]">
                                <Lock className="w-3 h-3" /> Enroll required
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-[#171715] truncate">{c.title}</p>
                          <p className="text-xs text-[#62605B] truncate">{c.subtitle}</p>
                        </div>
                      </div>
                      <span className="text-xs text-[#62605B] tabular-nums shrink-0">
                        {allowed ? `${count} ${count === 1 ? 'thread' : 'threads'}` : 'Locked'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : section === 'heatmap' ? (
            <PresenceHeatmapView />
          ) : (
            <ProfileViews
              onOpenCourse={(id) => openCourseWorkspace(id, 'overview')}
              onCreateCourse={() => setCourseModalState(null)}
            />
          )}
        </main>
      </div>

      {/* Course Editor Modal */}
      {courseModalState !== undefined && (
        <CourseEditorModal
          existingCourse={courseModalState}
          onClose={() => setCourseModalState(undefined)}
          onSaved={(savedId) => openCourseWorkspace(savedId, 'overview')}
        />
      )}

      {/* Account Switcher Modal */}
      {accountModalOpen && <TestAccountsModal onClose={() => setAccountModalOpen(false)} />}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-2.5 rounded-md border text-xs font-medium flex items-center gap-3 shadow-sm ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : toast.type === 'success'
                ? 'bg-[#EEF6F1] border-[#B7DFC7] text-[#14532D]'
                : 'bg-[#FFFFFF] border-[#E5E3DC] text-[#171715]'
          }`}
        >
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-[#62605B] hover:text-[#171715] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PlatformProvider>
        <AcademyShell />
      </PlatformProvider>
    </ErrorBoundary>
  );
}
