import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Database,
  Flag,
  Lock,
  Pin,
  Plus,
  Search,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { Course, CourseStatus, UserRole, UserStatus } from '../types/kagglearn';
import { formatRelativeTime } from '../utils/logic';
import { AnimatedNumber, KaggleTierBadge } from './KaggleTierBadge';
import { PresenceHeatmapView } from './PresenceHeatmapView';

export type AdminConsoleTab = 'overview' | 'users' | 'catalog' | 'moderation';

interface AdminControlCenterViewProps {
  activeTab: AdminConsoleTab;
  onChangeTab: (tab: AdminConsoleTab) => void;
  onOpenCourse: (
    courseId: string,
    tab?: 'overview' | 'lesson' | 'quiz' | 'forum' | 'activity',
    lessonId?: string,
  ) => void;
  onCreateCourse: () => void;
  onEditCourse: (course: Course) => void;
}

const ADMIN_TABS: { id: AdminConsoleTab; label: string }[] = [
  { id: 'overview', label: 'Platform Overview' },
  { id: 'users', label: 'User & Role Governance' },
  { id: 'catalog', label: 'Catalog Governance' },
  { id: 'moderation', label: 'Forum Moderation' },
];

export function AdminControlCenterView({
  activeTab,
  onChangeTab,
  onOpenCourse,
  onCreateCourse,
  onEditCourse,
}: AdminControlCenterViewProps) {
  const {
    currentUser,
    courses,
    allUsers,
    posts,
    quizSubmissions,
    presenceLogs,
    authorBadges,
    updateUserRole,
    updateUserStatus,
    updateCourseGovernance,
    deleteCourse,
    togglePinPost,
    toggleLockPost,
    toggleFlagPost,
    deleteForumPost,
    loadSampleCourses,
  } = usePlatform();

  const [seeding, setSeeding] = useState(false);

  // User governance state
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');

  // Course delete confirmation
  const [confirmDeleteCourseId, setConfirmDeleteCourseId] = useState<string | null>(null);

  // Forum moderation filters
  const [modFilter, setModFilter] = useState<'all' | 'flagged' | 'locked' | 'unanswered'>('all');
  const [modCourseFilter, setModCourseFilter] = useState<string>('all');
  const [modSearch, setModSearch] = useState('');

  const studentCount = useMemo(
    () => allUsers.filter((u) => u.role === 'student').length,
    [allUsers],
  );
  const teacherCount = useMemo(
    () => allUsers.filter((u) => u.role === 'teacher').length,
    [allUsers],
  );
  const flaggedCount = useMemo(() => posts.filter((p) => p.flagged).length, [posts]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      const st: UserStatus = u.status === 'suspended' ? 'suspended' : 'active';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
      );
    });
  }, [allUsers, userSearch, roleFilter, statusFilter]);

  const courseById = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  const filteredModPosts = useMemo(() => {
    const q = modSearch.trim().toLowerCase();
    return posts.filter((p) => {
      if (modCourseFilter !== 'all' && p.courseId !== modCourseFilter) return false;
      if (modFilter === 'flagged' && !p.flagged) return false;
      if (modFilter === 'locked' && !p.locked) return false;
      if (modFilter === 'unanswered' && p.hasVerifiedAnswer) return false;
      if (q) {
        const text = `${p.title} ${p.body} ${p.authorName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [posts, modCourseFilter, modFilter, modSearch]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Control Center Header */}
      <div className="border-b border-[#E5E3DC] pb-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold text-[#171715]">Admin Control Center</h1>
            <p className="text-xs text-[#62605B]">
              Global platform governance, RBAC user management, course lifecycle, and content
              moderation.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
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
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#171715] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] active:scale-[0.98] rounded-md cursor-pointer disabled:opacity-50"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{seeding ? 'Syncing...' : 'Seed / Reset Demo Data'}</span>
            </button>
            <button
              type="button"
              onClick={onCreateCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Course</span>
            </button>
          </div>
        </div>

        {/* Animated Admin Tabs */}
        <div className="flex items-center gap-5 overflow-x-auto text-xs font-medium -mb-4">
          {ADMIN_TABS.map((tab) => {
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
                  {tab.id === 'moderation' && flaggedCount > 0 ? ` (${flaggedCount} flagged)` : ''}
                </span>
                {active && (
                  <motion.span
                    layoutId="admin-console-tab-underline"
                    className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#165B3C]"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: EXECUTIVE PLATFORM OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-[#E5E7EB] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB] bg-[#FFFFFF]">
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Students</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={studentCount} />
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Teachers</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={teacherCount} />
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Courses</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={courses.length} />
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Forum Posts</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={posts.length} />
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Quiz Submissions</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={quizSubmissions.length} />
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">Weekly Sessions</p>
              <p className="text-lg font-semibold text-[#222222] mt-0.5">
                <AnimatedNumber value={presenceLogs.length} />
              </p>
            </div>
          </section>

          <PresenceHeatmapView />
        </div>
      )}

      {/* TAB 2: USER & ROLE GOVERNANCE */}
      {activeTab === 'users' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#222222]">
              User Directory ({filteredUsers.length} of {allUsers.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users..."
                  aria-label="Search platform users"
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222] focus:outline-none focus:border-[#165B3C]"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                aria-label="Filter users by role"
                className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222]"
              >
                <option value="all">All roles</option>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | UserStatus)}
                aria-label="Filter users by account status"
                className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222]"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="border border-[#E5E7EB] rounded-md overflow-x-auto bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F7F7] border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="py-2.5 px-4 font-medium">User</th>
                  <th className="py-2.5 px-4 font-medium">Email</th>
                  <th className="py-2.5 px-4 font-medium">Department</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium">Role</th>
                  <th className="py-2.5 px-4 font-medium text-right">Access Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredUsers.map((user) => {
                  const status: UserStatus = user.status === 'suspended' ? 'suspended' : 'active';
                  const isSelf = user.uid === currentUser.uid;
                  return (
                    <tr key={user.uid} className="hover:bg-[#F7F7F7]/60 transition-colors">
                      <td className="py-2.5 px-4 font-medium text-[#222222]">
                        {user.displayName}
                        {isSelf && <span className="text-[#6B7280] font-normal"> (you)</span>}
                      </td>
                      <td className="py-2.5 px-4 text-[#6B7280]">{user.email}</td>
                      <td className="py-2.5 px-4 text-[#6B7280]">{user.department || '—'}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium capitalize ${
                            status === 'suspended'
                              ? 'bg-red-50 border-red-200 text-red-800'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          aria-label={`Change role for ${user.displayName}`}
                          value={user.role}
                          onChange={(e) => void updateUserRole(user.uid, e.target.value as UserRole)}
                          className="px-2 py-1 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222] cursor-pointer"
                        >
                          <option value="student">student</option>
                          <option value="teacher">teacher</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            void updateUserStatus(
                              user.uid,
                              status === 'suspended' ? 'active' : 'suspended',
                            )
                          }
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-40 ${
                            status === 'suspended'
                              ? 'bg-[#FFFFFF] border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                              : 'bg-[#FFFFFF] border-[#E5E7EB] text-red-700 hover:bg-red-50'
                          }`}
                        >
                          {status === 'suspended' ? 'Reactivate' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: CATALOG GOVERNANCE */}
      {activeTab === 'catalog' && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-[#222222]">
            Course Catalog Governance ({courses.length})
          </h2>
          <div className="border border-[#E5E7EB] rounded-md overflow-x-auto bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F7F7] border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="py-2.5 px-4 font-medium">Course</th>
                  <th className="py-2.5 px-4 font-medium">Instructor</th>
                  <th className="py-2.5 px-4 font-medium">Featured</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium">Enrolled</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {courses.map((course) => {
                  const status: CourseStatus =
                    course.status || (course.published ? 'published' : 'draft');
                  return (
                    <tr key={course.id} className="hover:bg-[#F7F7F7]/60 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.id, 'overview')}
                          className="font-semibold text-[#222222] hover:text-[#165B3C] text-left cursor-pointer"
                        >
                          {course.title}
                        </button>
                        <p className="text-[#6B7280] mt-0.5">
                          c/{course.slug} · {course.level}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-[#6B7280]">{course.instructorName}</td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            void updateCourseGovernance(course.id, {
                              featured: !course.featured,
                            })
                          }
                          aria-label={`Toggle featured for ${course.title}`}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                            course.featured
                              ? 'bg-amber-50 border-amber-300 text-amber-800'
                              : 'bg-[#FFFFFF] border-[#E5E7EB] text-[#6B7280] hover:text-[#222222]'
                          }`}
                        >
                          <Star
                            className={`w-3 h-3 ${course.featured ? 'fill-amber-500 text-amber-500' : ''}`}
                          />
                          <span>{course.featured ? 'Featured' : 'Standard'}</span>
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Set status for ${course.title}`}
                          value={status}
                          onChange={(e) =>
                            void updateCourseGovernance(course.id, {
                              status: e.target.value as CourseStatus,
                            })
                          }
                          className="px-2 py-1 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222] cursor-pointer"
                        >
                          <option value="published">published</option>
                          <option value="draft">draft</option>
                          <option value="archived">archived</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#222222]">
                        {course.enrolledCount}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => onEditCourse(course)}
                          className="px-2.5 py-1 border border-[#E5E7EB] rounded-md text-[#222222] hover:bg-[#F7F7F7] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.id, 'overview')}
                          className="px-2.5 py-1 border border-[#E5E7EB] rounded-md text-[#165B3C] hover:bg-[#F7F7F7] cursor-pointer"
                        >
                          Inspect
                        </button>
                        {confirmDeleteCourseId === course.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCourse(course.id);
                              setConfirmDeleteCourseId(null);
                            }}
                            className="px-2.5 py-1 bg-red-600 text-[#FFFFFF] rounded-md hover:bg-red-700 cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete course ${course.title}`}
                            onClick={() => setConfirmDeleteCourseId(course.id)}
                            className="p-1.5 text-[#6B7280] hover:text-red-600 border border-[#E5E7EB] rounded-md cursor-pointer align-middle"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: GLOBAL FORUM MODERATION */}
      {activeTab === 'moderation' && (
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Threads' },
                  { id: 'flagged', label: `Flagged (${flaggedCount})` },
                  { id: 'locked', label: 'Locked' },
                  { id: 'unanswered', label: 'Unverified' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setModFilter(f.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    modFilter === f.id
                      ? 'bg-[#222222] text-[#FFFFFF] border-[#222222]'
                      : 'bg-[#FFFFFF] text-[#6B7280] border-[#E5E7EB] hover:text-[#222222]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={modSearch}
                onChange={(e) => setModSearch(e.target.value)}
                placeholder="Search threads..."
                aria-label="Search moderation threads"
                className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222] focus:outline-none focus:border-[#165B3C] w-44"
              />
              <select
                value={modCourseFilter}
                onChange={(e) => setModCourseFilter(e.target.value)}
                aria-label="Filter moderation threads by course"
                className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222]"
              >
                <option value="all">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    c/{c.slug}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB] bg-[#FFFFFF]">
            {filteredModPosts.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#6B7280]">
                No forum threads match the active moderation filters.
              </p>
            ) : (
              filteredModPosts.map((post) => {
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
                        {post.locked && <span className="text-amber-700 font-medium">· Locked</span>}
                        {post.flagged && <span className="text-red-700 font-medium">· Flagged</span>}
                        <span>·</span>
                        <span>
                          {post.authorName} ({post.authorRole})
                        </span>
                        {badge && (
                          <KaggleTierBadge
                            tier={badge.tier}
                            scorePercent={badge.scorePercent}
                            size="xs"
                          />
                        )}
                        <span>·</span>
                        <span>{formatRelativeTime(post.createdAt)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenCourse(post.courseId, 'forum')}
                        className="text-left text-sm font-semibold text-[#222222] hover:text-[#165B3C] cursor-pointer"
                      >
                        {post.title}
                      </button>
                      <p className="text-xs text-[#6B7280] line-clamp-1">{post.body}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void togglePinPost(post.id, !post.pinned)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs border border-[#E5E7EB] rounded-md text-[#222222] hover:bg-[#F7F7F7] cursor-pointer"
                      >
                        <Pin className="w-3 h-3" />
                        <span>{post.pinned ? 'Unpin' : 'Pin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleLockPost(post.id, !post.locked)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs border border-[#E5E7EB] rounded-md text-[#222222] hover:bg-[#F7F7F7] cursor-pointer"
                      >
                        {post.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{post.locked ? 'Unlock' : 'Lock'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFlagPost(post.id, !post.flagged)}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-xs border rounded-md cursor-pointer ${
                          post.flagged
                            ? 'border-red-300 bg-red-50 text-red-800'
                            : 'border-[#E5E7EB] text-[#6B7280] hover:text-[#222222]'
                        }`}
                      >
                        <Flag className="w-3 h-3" />
                        <span>{post.flagged ? 'Clear Flag' : 'Flag'}</span>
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
        </section>
      )}
    </div>
  );
}
