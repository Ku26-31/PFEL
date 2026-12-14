import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Check, Lock, ShieldAlert, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { Course, KaggleTier } from '../types/kagglearn';
import { AnimatedNumber, KAGGLE_TIER_THEMES, KaggleTierBadge } from './KaggleTierBadge';

interface CourseQuizViewProps {
  course: Course;
  onEnroll?: () => void;
}

const TIER_ORDER: KaggleTier[] = ['Grandmaster', 'Master', 'Expert', 'Contributor', 'Novice'];

export function CourseQuizView({ course, onEnroll }: CourseQuizViewProps) {
  const {
    currentUser,
    effectiveRole,
    courseQuizzes,
    quizSubmissions,
    enrollments,
    submitCourseQuiz,
  } = usePlatform();

  const questions = useMemo(() => courseQuizzes[course.id] || [], [courseQuizzes, course.id]);
  const isStudent = effectiveRole === 'student';
  const enrollment = useMemo(
    () => enrollments.find((e) => e.courseId === course.id) ?? null,
    [enrollments, course.id],
  );

  const mySubmission = useMemo(
    () =>
      quizSubmissions.find(
        (s) => s.courseId === course.id && s.userId === currentUser.uid,
      ) ?? null,
    [quizSubmissions, course.id, currentUser.uid],
  );

  const courseSubmissions = useMemo(
    () => quizSubmissions.filter((s) => s.courseId === course.id),
    [quizSubmissions, course.id],
  );

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);

  // ---------------- INSTRUCTOR / ADMIN READ-ONLY PREVIEW ----------------
  if (!isStudent) {
    const avgScore =
      courseSubmissions.length > 0
        ? Math.round(
            courseSubmissions.reduce((sum, s) => sum + s.scorePercent, 0) /
              courseSubmissions.length,
          )
        : null;

    const tierCounts = TIER_ORDER.map((t) => ({
      tier: t,
      count: courseSubmissions.filter((s) => s.tier === t).length,
    }));

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="border border-[#E5E7EB] rounded-md bg-[#F7F7F7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#222222]">
              {effectiveRole === 'teacher' ? 'Instructor Quiz Preview' : 'Admin Quiz Audit'} — Read Only
            </p>
            <p className="text-xs text-[#6B7280]">
              Only enrolled student accounts can take graded assessments. Reviewing {questions.length}{' '}
              graded questions and cohort score distribution.
            </p>
          </div>
          <span className="text-xs font-medium text-[#165B3C] whitespace-nowrap shrink-0">
            Single-Attempt Enforced
          </span>
        </div>

        {/* Cohort Score Summary */}
        <section className="grid grid-cols-2 sm:grid-cols-4 border border-[#E5E7EB] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB] bg-[#FFFFFF]">
          <div className="p-4">
            <p className="text-xs text-[#6B7280]">Questions</p>
            <p className="text-lg font-semibold text-[#222222] tabular-nums mt-0.5">
              {questions.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#6B7280]">Submissions</p>
            <p className="text-lg font-semibold text-[#222222] tabular-nums mt-0.5">
              {courseSubmissions.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#6B7280]">Average Score</p>
            <p className="text-lg font-semibold text-[#222222] tabular-nums mt-0.5">
              {avgScore != null ? `${avgScore}%` : '—'}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#6B7280]">Top Tier Earned</p>
            <p className="text-sm font-semibold text-[#222222] mt-1">
              {tierCounts.find((t) => t.count > 0)?.tier ?? 'None yet'}
            </p>
          </div>
        </section>

        {/* Tier Distribution */}
        <div className="flex flex-wrap items-center gap-2">
          {tierCounts.map(({ tier, count }) => (
            <div key={tier} className="inline-flex items-center gap-1.5">
              <KaggleTierBadge tier={tier} size="xs" />
              <span className="text-xs text-[#6B7280] tabular-nums">×{count}</span>
            </div>
          ))}
        </div>

        {/* Answer Key Preview */}
        {questions.length === 0 ? (
          <div className="border border-[#E5E7EB] rounded-md p-6 bg-[#F7F7F7] text-xs text-[#6B7280]">
            No graded quiz questions configured for this course yet.
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="border border-[#E5E7EB] rounded-md bg-[#FFFFFF] p-4 space-y-3"
              >
                <p className="text-sm font-semibold text-[#222222]">
                  {idx + 1}. {q.question}
                </p>
                <ul className="space-y-1.5">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === q.correctIndex;
                    return (
                      <li
                        key={optIdx}
                        className={`px-3 py-2 rounded-md border text-xs flex items-center justify-between gap-2 ${
                          isCorrect
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                            : 'bg-[#FFFFFF] border-[#E5E7EB] text-[#6B7280]'
                        }`}
                      >
                        <span>{opt}</span>
                        {isCorrect && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 shrink-0">
                            <Check className="w-3.5 h-3.5" /> Answer Key
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="text-xs text-[#6B7280] bg-[#F7F7F7] border border-[#E5E7EB] rounded-md px-3 py-2">
                  <strong className="text-[#222222]">Rationale:</strong> {q.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ---------------- STUDENT: NOT ENROLLED GATE ----------------
  if (!enrollment) {
    return (
      <div className="max-w-3xl mx-auto border border-[#E5E7EB] rounded-md bg-[#F7F7F7] p-8 text-center space-y-3">
        <Lock className="w-5 h-5 text-[#6B7280] mx-auto" />
        <h2 className="text-sm font-semibold text-[#222222]">Enrollment Required for Course Quiz</h2>
        <p className="text-xs text-[#6B7280] max-w-md mx-auto">
          Enroll in {course.title} to unlock the graded single-attempt assessment and earn your
          Kaggle-style proficiency badge.
        </p>
        {onEnroll && (
          <button
            type="button"
            onClick={onEnroll}
            className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] transition-all rounded-md cursor-pointer"
          >
            Enroll in Course
          </button>
        )}
      </div>
    );
  }

  // ---------------- STUDENT: FINAL LOCKED RESULT CARD ----------------
  if (mySubmission) {
    const animateNow = justSubmittedId === mySubmission.id;
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <motion.section
          initial={animateNow ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="border border-[#E5E7EB] rounded-md bg-[#FFFFFF] p-6 space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                <Lock className="w-3.5 h-3.5 text-[#222222]" />
                <span>Attempt Locked — Final Grade Recorded</span>
              </div>
              <h2 className="text-lg font-semibold text-[#222222]">{course.title} — Final Result</h2>
              <p className="text-xs text-[#6B7280] tabular-nums">
                Submitted {new Date(mySubmission.submittedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}{' '}
                · {mySubmission.correctCount} of {mySubmission.totalQuestions} correct
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-[#6B7280]">Final Score</p>
                <p className="text-3xl font-bold text-[#222222] font-mono">
                  <AnimatedNumber value={mySubmission.scorePercent} suffix="%" />
                </p>
              </div>
              <KaggleTierBadge
                tier={mySubmission.tier}
                scorePercent={mySubmission.scorePercent}
                size="lg"
                animateReveal={animateNow}
              />
            </div>
          </div>

          {/* Tier Scale Legend */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#6B7280] mr-1">Grading Tiers:</span>
            {TIER_ORDER.map((t) => {
              const active = t === mySubmission.tier;
              const theme = KAGGLE_TIER_THEMES[t];
              return (
                <span
                  key={t}
                  style={
                    active
                      ? { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }
                      : undefined
                  }
                  className={`px-2 py-0.5 rounded border text-[11px] tabular-nums ${
                    active
                      ? 'font-semibold'
                      : 'bg-[#F7F7F7] border-[#E5E7EB] text-[#6B7280]'
                  }`}
                >
                  {t} ({theme.range})
                </span>
              );
            })}
          </div>
        </motion.section>

        {/* Full Question-by-Question Review */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#222222]">Answer Review</h3>
          <div className="space-y-3">
            {questions.map((q, idx) => {
              const picked = mySubmission.answers[q.id];
              const isCorrect = picked === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="border border-[#E5E7EB] rounded-md bg-[#FFFFFF] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#222222]">
                      {idx + 1}. {q.question}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                        isCorrect ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Correct
                        </>
                      ) : (
                        <>
                          <X className="w-3.5 h-3.5" /> Incorrect
                        </>
                      )}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const chosen = picked === optIdx;
                      const correct = optIdx === q.correctIndex;
                      let cls = 'bg-[#FFFFFF] border-[#E5E7EB] text-[#6B7280]';
                      if (correct) {
                        cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium';
                      } else if (chosen && !correct) {
                        cls = 'bg-red-50 border-red-300 text-red-900 font-medium';
                      }
                      return (
                        <div
                          key={optIdx}
                          className={`px-3 py-2 rounded-md border text-xs flex items-center justify-between gap-2 ${cls}`}
                        >
                          <span>{opt}</span>
                          {chosen && (
                            <span className="text-[11px] uppercase tracking-wide shrink-0">
                              Your choice
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-[#6B7280] bg-[#F7F7F7] border border-[#E5E7EB] rounded-md px-3 py-2">
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ---------------- STUDENT: SINGLE-ATTEMPT ACTIVE QUIZ ----------------
  const answeredCount = Object.keys(answers).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      const result = await submitCourseQuiz(course.id, answers);
      if (result) {
        setJustSubmittedId(result.id);
        setConfirmOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Mandatory Single-Attempt Warning Banner */}
      <div
        role="alert"
        className="border border-amber-300 bg-amber-50 rounded-md p-4 flex items-start gap-3"
      >
        <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-amber-950">
            Single Attempt Only — Once submitted, your score is final and cannot be retaken.
          </p>
          <p className="text-xs text-amber-900/80">
            Your percentage score automatically awards a permanent Kaggle-style proficiency badge
            (Novice → Contributor → Expert → Master → Grandmaster) visible on your profile, forum
            posts, and instructor gradebook.
          </p>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="border border-[#E5E7EB] rounded-md p-6 bg-[#F7F7F7] text-xs text-[#6B7280]">
          No graded quiz questions have been published for this course yet.
        </div>
      ) : (
        <>
          {/* Progress Bar */}
          <div className="flex items-center justify-between gap-4 border border-[#E5E7EB] rounded-md bg-[#F7F7F7] px-4 py-3 text-xs">
            <span className="font-medium text-[#222222] tabular-nums">
              {answeredCount} of {questions.length} questions answered
            </span>
            <div className="w-40 h-1.5 bg-[#E5E7EB] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#165B3C] transition-all duration-300"
                style={{
                  width: `${Math.round((answeredCount / questions.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Question Cards */}
          <div className="space-y-4">
            {questions.map((q, idx) => {
              const picked = answers[q.id];
              return (
                <fieldset
                  key={q.id}
                  className="border border-[#E5E7EB] rounded-md bg-[#FFFFFF] p-5 space-y-3"
                >
                  <legend className="text-sm font-semibold text-[#222222] leading-snug">
                    {idx + 1}. {q.question}
                  </legend>
                  <div className="space-y-2 pt-1">
                    {q.options.map((opt, optIdx) => {
                      const selected = picked === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                            setConfirmOpen(false);
                          }}
                          className={`w-full text-left px-3.5 py-2.5 rounded-md border text-xs flex items-center gap-3 transition-all active:scale-[0.99] cursor-pointer ${
                            selected
                              ? 'bg-[#EEF6F1] border-[#165B3C] text-[#171715] font-medium'
                              : 'bg-[#FFFFFF] border-[#E5E3DC] text-[#171715] hover:bg-[#FAF9F6]'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              selected
                                ? 'border-[#165B3C] bg-[#165B3C]'
                                : 'border-[#CFCBC0] bg-[#FFFFFF]'
                            }`}
                          >
                            {selected && <span className="w-1.5 h-1.5 rounded-full bg-[#FFFFFF]" />}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>

          {/* Submission & Final Confirmation Bar */}
          <div className="border border-[#E5E7EB] rounded-md bg-[#F7F7F7] p-4">
            {!confirmOpen ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#6B7280]">
                  {allAnswered
                    ? 'All questions answered. Review carefully before locking your single attempt.'
                    : `Answer all ${questions.length} questions to unlock submission.`}
                </p>
                <button
                  type="button"
                  disabled={!allAnswered || submitting}
                  onClick={() => setConfirmOpen(true)}
                  className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-40 active:scale-[0.98] transition-all rounded-md whitespace-nowrap cursor-pointer"
                >
                  Submit Final Quiz
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-xs text-[#222222]">
                  <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <span>
                    <strong>Confirm final submission?</strong> Once graded, this attempt is
                    permanently locked and cannot be retaken.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmOpen(false)}
                    className="px-3 py-1.5 text-xs font-medium text-[#6B7280] bg-[#FFFFFF] border border-[#E5E7EB] hover:text-[#222222] rounded-md cursor-pointer"
                  >
                    Review Answers
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleFinalSubmit()}
                    className="px-4 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#222222] hover:bg-[#333333] disabled:opacity-50 active:scale-[0.98] transition-all rounded-md whitespace-nowrap cursor-pointer"
                  >
                    {submitting ? 'Grading...' : 'Confirm & Lock Grade'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
