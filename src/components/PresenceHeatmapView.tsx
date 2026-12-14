import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { DAYS_OF_WEEK, TIME_BLOCKS, type HeatmapCell } from '../types/kagglearn';
import { aggregatePresenceHeatmap, getAvailableWeeks } from '../utils/logic';

interface PresenceHeatmapViewProps {
  defaultCourseId?: string;
}

const INTENSITY_STYLES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[#FAF9F6] border-[#E5E3DC] text-[#62605B]',
  1: 'bg-[#DCFCE7] border-[#BBF7D0] text-[#14532D]',
  2: 'bg-[#86EFAC] border-[#4ADE80] text-[#14532D]',
  3: 'bg-[#166534] border-[#14532D] text-[#FFFFFF]',
  4: 'bg-[#0D3B22] border-[#082616] text-[#FFFFFF]',
};

export function PresenceHeatmapView({ defaultCourseId = 'all' }: PresenceHeatmapViewProps) {
  const {
    presenceLogs,
    courses,
    currentUser,
    effectiveRole,
    publicProfiles,
    logPresence,
  } = usePlatform();

  const isStudent = effectiveRole === 'student';
  const canInspectCohort = effectiveRole === 'teacher' || effectiveRole === 'admin';

  const scopedCourses = useMemo(() => {
    if (effectiveRole === 'teacher') {
      return courses.filter((c) => c.instructorId === currentUser.uid);
    }
    return courses;
  }, [courses, effectiveRole, currentUser.uid]);

  const [courseFilter, setCourseFilter] = useState<string>(defaultCourseId);
  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [scopeUserId, setScopeUserId] = useState<string>(
    canInspectCohort ? 'all' : currentUser.uid,
  );
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const [logging, setLogging] = useState(false);

  useEffect(() => {
    setCourseFilter(defaultCourseId);
  }, [defaultCourseId]);

  useEffect(() => {
    setScopeUserId(canInspectCohort ? 'all' : currentUser.uid);
  }, [canInspectCohort, currentUser.uid]);

  const availableWeeks = useMemo(() => getAvailableWeeks(presenceLogs), [presenceLogs]);

  const studentOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of publicProfiles) {
      if (p.role === 'student') map.set(p.uid, p.displayName);
    }
    for (const log of presenceLogs) {
      if (!map.has(log.userId)) map.set(log.userId, log.userName);
    }
    return Array.from(map.entries()).map(([uid, name]) => ({ uid, name }));
  }, [publicProfiles, presenceLogs]);

  const summary = useMemo(
    () =>
      aggregatePresenceHeatmap(presenceLogs, {
        courseId: courseFilter,
        weekKey: weekFilter,
        userId: canInspectCohort ? scopeUserId : currentUser.uid,
      }),
    [presenceLogs, courseFilter, weekFilter, canInspectCohort, scopeUserId, currentUser.uid],
  );

  const handleLogStudy = async () => {
    if (!isStudent) return;
    const targetCourseId =
      courseFilter !== 'all' ? courseFilter : courses[0]?.id || 'course-python-ds';
    setLogging(true);
    try {
      await logPresence(targetCourseId, 'study_session', 20);
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#222222]">
            {effectiveRole === 'admin'
              ? 'Global Platform Activity Heatmap'
              : effectiveRole === 'teacher'
                ? 'Cohort Presence Inspector'
                : 'Study Activity Heatmap'}
          </h2>
          <p className="text-xs text-[#6B7280]">
            Active study minutes across Monday–Sunday and 4-hour daily blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter heatmap by course"
            className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222] cursor-pointer"
          >
            <option value="all">
              {effectiveRole === 'teacher' ? 'All My Courses' : 'All Courses'}
            </option>
            {scopedCourses.map((c) => (
              <option key={c.id} value={c.id}>
                c/{c.slug}
              </option>
            ))}
          </select>

          <select
            value={weekFilter}
            onChange={(e) => setWeekFilter(e.target.value)}
            aria-label="Filter heatmap by week"
            className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222] cursor-pointer"
          >
            <option value="all">All Weeks</option>
            {availableWeeks.map((wk) => (
              <option key={wk} value={wk}>
                {wk}
              </option>
            ))}
          </select>

          {canInspectCohort && (
            <select
              value={scopeUserId}
              onChange={(e) => setScopeUserId(e.target.value)}
              aria-label="Switch between cohort and individual student heatmap"
              className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#222222] cursor-pointer"
            >
              <option value="all">Cohort (All Learners)</option>
              {studentOptions.map((s) => (
                <option key={s.uid} value={s.uid}>
                  Student: {s.name}
                </option>
              ))}
            </select>
          )}

          {isStudent && (
            <button
              type="button"
              disabled={logging}
              onClick={() => void handleLogStudy()}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{logging ? 'Logging...' : 'Log +20m'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#E5E7EB] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB] bg-[#FFFFFF]">
        <div className="p-3.5">
          <p className="text-xs text-[#6B7280]">Active Study Time</p>
          <p className="text-base font-semibold text-[#222222] tabular-nums mt-0.5">
            {summary.totalMinutes} min
          </p>
        </div>
        <div className="p-3.5">
          <p className="text-xs text-[#6B7280]">Recorded Events</p>
          <p className="text-base font-semibold text-[#222222] tabular-nums mt-0.5">
            {summary.totalEvents}
          </p>
        </div>
        <div className="p-3.5">
          <p className="text-xs text-[#6B7280]">Peak Window</p>
          <p className="text-base font-semibold text-[#222222] tabular-nums mt-0.5">
            {summary.peakCell ? `${summary.peakCell.day} ${summary.peakCell.timeBlock}` : '—'}
          </p>
        </div>
        <div className="p-3.5">
          <p className="text-xs text-[#6B7280]">Most Active Day</p>
          <p className="text-base font-semibold text-[#222222] tabular-nums mt-0.5">
            {summary.topDay ? `${summary.topDay.day} (${summary.topDay.minutes}m)` : '—'}
          </p>
        </div>
      </div>

      {/* 7x6 Heatmap Matrix */}
      <div className="border border-[#E5E7EB] rounded-md bg-[#FFFFFF] p-4 space-y-4">
        <div className="overflow-x-auto">
          <div className="min-w-[540px] space-y-1.5">
            <div className="grid grid-cols-8 gap-1.5 text-xs text-[#6B7280] font-medium">
              <div className="px-1">Time Block</div>
              {DAYS_OF_WEEK.map((day) => (
                <div key={day} className="text-center">
                  {day}
                </div>
              ))}
            </div>

            {TIME_BLOCKS.map((block) => (
              <div key={block.id} className="grid grid-cols-8 gap-1.5 items-center">
                <div className="text-xs text-[#6B7280] tabular-nums px-1">{block.shortLabel}</div>
                {DAYS_OF_WEEK.map((day) => {
                  const cell = summary.grid[block.id][day];
                  const isHovered =
                    hoveredCell?.day === cell.day && hoveredCell?.timeBlock === cell.timeBlock;
                  return (
                    <button
                      key={`${block.id}-${day}`}
                      type="button"
                      onMouseEnter={() => setHoveredCell(cell)}
                      onFocus={() => setHoveredCell(cell)}
                      onMouseLeave={() => setHoveredCell(null)}
                      aria-label={`${day} ${block.label}: ${cell.minutes} active minutes across ${cell.events} events`}
                      className={`h-10 rounded border text-xs font-medium tabular-nums transition-all duration-150 cursor-pointer ${
                        INTENSITY_STYLES[cell.intensity]
                      } ${isHovered ? 'ring-2 ring-[#165B3C]/60 scale-[1.03] z-10' : ''}`}
                    >
                      {cell.minutes > 0 ? `${cell.minutes}m` : '·'}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Footer Inspection Bar & Legend with Smooth Fade */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E5E7EB] text-xs text-[#6B7280] min-h-[28px]">
          <div className="tabular-nums">
            <AnimatePresence mode="wait">
              {hoveredCell ? (
                <motion.span
                  key={`${hoveredCell.day}-${hoveredCell.timeBlock}`}
                  initial={{ opacity: 0, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="inline-block"
                >
                  <strong className="text-[#222222]">
                    {hoveredCell.day} {hoveredCell.timeBlock}
                  </strong>
                  : {hoveredCell.minutes} active minutes · {hoveredCell.events}{' '}
                  {hoveredCell.events === 1 ? 'event' : 'events'}
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="inline-block"
                >
                  Hover or focus any cell to inspect exact active minutes and event count.
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                aria-label={`Intensity level ${lvl}`}
                className={`w-3.5 h-3.5 rounded-sm border ${INTENSITY_STYLES[lvl]}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
