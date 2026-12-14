import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { Course, Lesson } from '../types/kagglearn';
import { formatFileSize } from '../utils/logic';
import { MarkdownRenderer } from './MarkdownRenderer';

interface LessonViewerProps {
  course: Course;
  lesson: Lesson;
  lessonIndex: number;
  totalLessons: number;
  isCompleted: boolean;
  canEdit: boolean;
  onEditLesson: () => void;
  onDeleteLesson?: () => void;
  onOpenDiscussions: () => void;
  onSelectPrev?: () => void;
  onSelectNext?: () => void;
}

export function LessonViewer({
  course,
  lesson,
  lessonIndex,
  totalLessons,
  isCompleted,
  canEdit,
  onEditLesson,
  onDeleteLesson,
  onOpenDiscussions,
  onSelectPrev,
  onSelectNext,
}: LessonViewerProps) {
  const {
    effectiveRole,
    toggleLessonComplete,
    uploadLocalFile,
    saveLesson,
    showToast,
  } = usePlatform();

  const isStudent = effectiveRole === 'student';

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  useEffect(() => {
    setSelectedAnswers({});
    setSubmittedQuiz(false);
    setCopiedCode(false);
  }, [lesson.id]);

  const handleCopyCode = async () => {
    if (!lesson.codeSnippet) return;
    try {
      await navigator.clipboard.writeText(lesson.codeSnippet);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showToast('Unable to copy code.', 'error');
    }
  };

  const handleQuickFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = [...lesson.attachments];
      for (const file of Array.from(files)) {
        const att = await uploadLocalFile(course.id, file, setUploadPct);
        uploaded.push(att);
      }
      await saveLesson({
        id: lesson.id,
        courseId: course.id,
        title: lesson.title,
        summary: lesson.summary,
        order: lesson.order,
        durationMinutes: lesson.durationMinutes,
        mediaType: lesson.mediaType,
        markdownContent: lesson.markdownContent,
        videoUrl: lesson.videoUrl,
        audioUrl: lesson.audioUrl,
        externalUrl: lesson.externalUrl,
        codeSnippet: lesson.codeSnippet,
        codeLanguage: lesson.codeLanguage,
        attachments: uploaded,
        quiz: lesson.quiz,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handlePracticeCheck = async () => {
    if (!isStudent) return;
    setSubmittedQuiz(true);
    if (lesson.quiz.length > 0) {
      const correctCount = lesson.quiz.filter(
        (q) => selectedAnswers[q.id] === q.correctIndex,
      ).length;
      const score = Math.round((correctCount / lesson.quiz.length) * 100);
      if (!isCompleted && score === 100) {
        await toggleLessonComplete(course.id, lesson.id, score);
      }
    }
  };

  const quizCorrectCount = lesson.quiz.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex,
  ).length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Center Focused Lesson Content */}
      <article className="xl:col-span-8 max-w-[740px] space-y-6">
        {/* Compact Lesson Title & Metadata */}
        <header className="border-b border-[#E5E7EB] pb-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#6B7280] tabular-nums">
              Lesson {lessonIndex + 1} of {totalLessons} · {lesson.durationMinutes} min ·{' '}
              {lesson.mediaType}
            </p>
            <div className="flex items-center gap-2">
              {!isStudent && (
                <span className="px-2 py-1 text-[11px] font-medium bg-[#F7F7F7] border border-[#E5E7EB] text-[#6B7280] rounded-md">
                  {effectiveRole === 'admin' ? 'Admin Preview' : 'Instructor Preview'}
                </span>
              )}
              {canEdit && (
                <>
                  <button
                    type="button"
                    onClick={onEditLesson}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#222222] hover:bg-[#F7F7F7] border border-[#E5E7EB] rounded-md cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  {onDeleteLesson && (
                    <button
                      type="button"
                      onClick={onDeleteLesson}
                      aria-label="Delete lesson"
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 border border-[#E5E7EB] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </>
              )}
              {isStudent && (
                <button
                  type="button"
                  disabled={savingCompletion}
                  onClick={async () => {
                    setSavingCompletion(true);
                    try {
                      await toggleLessonComplete(course.id, lesson.id);
                    } finally {
                      setSavingCompletion(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md border transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
                    isCompleted
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-[#FFFFFF] text-[#222222] border-[#E5E7EB] hover:bg-[#F7F7F7]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
                </button>
              )}
            </div>
          </div>

          <h2 className="font-display text-2xl font-semibold text-[#171715]">{lesson.title}</h2>
          {lesson.summary && <p className="text-sm text-[#6B7280]">{lesson.summary}</p>}
        </header>

        {/* Embedded Video Player */}
        {lesson.videoUrl && (
          <div className="aspect-video w-full rounded-md overflow-hidden border border-[#E5E7EB] bg-[#222222]">
            <iframe
              src={lesson.videoUrl}
              title={lesson.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {/* Embedded Audio Player */}
        {lesson.audioUrl && (
          <div className="p-4 border border-[#E5E7EB] rounded-md bg-[#F7F7F7] space-y-2">
            <p className="text-xs font-medium text-[#222222]">Audio Briefing</p>
            <audio controls src={lesson.audioUrl} className="w-full h-9" />
          </div>
        )}

        {/* Markdown Notes */}
        {lesson.markdownContent && (
          <div className="prose-sm text-[#222222]">
            <MarkdownRenderer content={lesson.markdownContent} />
          </div>
        )}

        {/* Monospace Code Block */}
        {lesson.codeSnippet && (
          <section className="border border-[#E5E7EB] rounded-md overflow-hidden">
            <div className="px-4 py-2 bg-[#F7F7F7] border-b border-[#E5E7EB] flex items-center justify-between text-xs">
              <span className="font-medium text-[#6B7280] uppercase">
                {lesson.codeLanguage || 'code'}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="inline-flex items-center gap-1 text-[#6B7280] hover:text-[#222222] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 bg-[#1E1E1E] text-[#F3F4F6] text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{lesson.codeSnippet}</code>
            </pre>
          </section>
        )}

        {/* Practice Exercise (Interactive for Students Only; Answer Key Preview for Teacher/Admin) */}
        {lesson.quiz.length > 0 && (
          <section className="border border-[#E5E7EB] rounded-md p-5 bg-[#FFFFFF] space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 className="text-sm font-semibold text-[#222222]">
                {isStudent ? 'Practice Check (Ungraded)' : 'Practice Check — Answer Key Preview'}
              </h3>
              {isStudent && submittedQuiz && (
                <span className="text-xs font-medium tabular-nums text-[#222222]">
                  Score: {quizCorrectCount}/{lesson.quiz.length}
                </span>
              )}
            </div>

            <div className="space-y-5">
              {lesson.quiz.map((q, qIdx) => {
                const picked = selectedAnswers[q.id];
                const isRight = picked === q.correctIndex;
                return (
                  <div key={q.id} className="space-y-2.5">
                    <p className="text-sm font-medium text-[#222222]">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        if (!isStudent) {
                          const isKey = optIdx === q.correctIndex;
                          return (
                            <div
                              key={optIdx}
                              className={`w-full px-3.5 py-2 text-xs border rounded-md flex items-center justify-between ${
                                isKey
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium'
                                  : 'bg-[#FFFFFF] border-[#E5E7EB] text-[#6B7280]'
                              }`}
                            >
                              <span>{opt}</span>
                              {isKey && <span className="text-emerald-700">Correct</span>}
                            </div>
                          );
                        }

                        const isSelected = picked === optIdx;
                        let style =
                          'bg-[#FFFFFF] border-[#E5E7EB] text-[#222222] hover:bg-[#F7F7F7]';
                        if (submittedQuiz && optIdx === q.correctIndex) {
                          style = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-medium';
                        } else if (submittedQuiz && isSelected && optIdx !== q.correctIndex) {
                          style = 'bg-red-50 border-red-400 text-red-900';
                        } else if (isSelected) {
                          style = 'bg-[#EEF6F1] border-[#165B3C] text-[#171715] font-medium';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                              setSubmittedQuiz(false);
                            }}
                            className={`w-full text-left px-3.5 py-2 text-xs border rounded-md transition-colors cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {(submittedQuiz || !isStudent) && (
                      <p
                        className={`text-xs px-3 py-2 rounded-md border ${
                          !isStudent || isRight
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        {!isStudent ? 'Explanation: ' : isRight ? 'Correct. ' : 'Review: '}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {isStudent && (
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={Object.keys(selectedAnswers).length < lesson.quiz.length}
                  onClick={() => void handlePracticeCheck()}
                  className="px-4 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-40 active:scale-[0.98] rounded-md cursor-pointer"
                >
                  Check Practice Answer
                </button>
                {submittedQuiz && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnswers({});
                      setSubmittedQuiz(false);
                    }}
                    className="text-xs text-[#6B7280] hover:text-[#222222] cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Previous / Next Lesson Navigation Footer */}
        <footer className="border-t border-[#E5E7EB] pt-5 flex items-center justify-between gap-3">
          {onSelectPrev ? (
            <button
              type="button"
              onClick={onSelectPrev}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#222222] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F7F7F7] active:scale-[0.98] rounded-md cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous Lesson</span>
            </button>
          ) : (
            <span />
          )}

          {onSelectNext ? (
            <button
              type="button"
              onClick={onSelectNext}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#222222] hover:bg-[#333333] active:scale-[0.98] rounded-md cursor-pointer"
            >
              <span>Next Lesson</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : isStudent ? (
            <button
              type="button"
              onClick={() => {
                if (!isCompleted) void toggleLessonComplete(course.id, lesson.id);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] rounded-md cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isCompleted ? 'Course Lesson Complete' : 'Finish & Complete'}</span>
            </button>
          ) : (
            <span className="text-xs text-[#6B7280]">End of syllabus</span>
          )}
        </footer>
      </article>

      {/* Right Contextual Sidebar */}
      <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-16">
        <div className="border border-[#E5E7EB] rounded-md bg-[#F7F7F7] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#222222]">Lesson Resources</h3>
            {canEdit && (
              <label className="inline-flex items-center gap-1 text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer">
                <Upload className="w-3 h-3" />
                <span>{uploading ? `${uploadPct}%` : 'Upload'}</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => void handleQuickFileUpload(e.target.files)}
                />
              </label>
            )}
          </div>

          {lesson.externalUrl && (
            <a
              href={lesson.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 p-2.5 bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-xs text-[#222222] hover:border-[#165B3C] transition-colors"
            >
              <span className="truncate">Official Reference Documentation</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
            </a>
          )}

          {lesson.attachments.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No downloadable files attached to this lesson.</p>
          ) : (
            <ul className="space-y-1.5">
              {lesson.attachments.map((att) => (
                <li key={att.id}>
                  <a
                    href={att.storageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 p-2.5 bg-[#FFFFFF] border border-[#E5E7EB] rounded-md hover:border-[#165B3C] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#222222] truncate">{att.fileName}</p>
                      <p className="text-[11px] text-[#6B7280] tabular-nums">
                        {formatFileSize(att.sizeBytes)}
                      </p>
                    </div>
                    <Download className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-[#E5E7EB] rounded-md bg-[#FFFFFF] p-4 space-y-2">
          <h3 className="text-xs font-semibold text-[#222222]">Course Discussion</h3>
          <p className="text-xs text-[#6B7280]">
            Ask questions or review verified instructor answers in c/{course.slug}.
          </p>
          <button
            type="button"
            onClick={onOpenDiscussions}
            className="w-full py-1.5 px-3 text-xs font-medium text-[#222222] bg-[#F7F7F7] border border-[#E5E7EB] hover:bg-[#E5E7EB]/60 active:scale-[0.98] rounded-md cursor-pointer"
          >
            Open c/{course.slug} Forum
          </button>
        </div>
      </aside>
    </div>
  );
}
