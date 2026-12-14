import React, { useState } from 'react';
import { Paperclip, Plus, Trash2, Upload, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { Lesson, LessonAttachment, MediaType, QuizQuestion } from '../types/kagglearn';
import { formatFileSize, sanitizeId } from '../utils/logic';

interface LessonEditorModalProps {
  courseId: string;
  existingLesson?: Lesson | null;
  nextOrder?: number;
  onClose: () => void;
}

export function LessonEditorModal({
  courseId,
  existingLesson,
  nextOrder = 1,
  onClose,
}: LessonEditorModalProps) {
  const { saveLesson, uploadLocalFile, showToast } = usePlatform();

  const [title, setTitle] = useState(existingLesson?.title || '');
  const [summary, setSummary] = useState(existingLesson?.summary || '');
  const [durationMinutes, setDurationMinutes] = useState(
    String(existingLesson?.durationMinutes || 20),
  );
  const [mediaType, setMediaType] = useState<MediaType>(existingLesson?.mediaType || 'markdown');
  const [markdownContent, setMarkdownContent] = useState(existingLesson?.markdownContent || '');
  const [videoUrl, setVideoUrl] = useState(existingLesson?.videoUrl || '');
  const [audioUrl, setAudioUrl] = useState(existingLesson?.audioUrl || '');
  const [externalUrl, setExternalUrl] = useState(existingLesson?.externalUrl || '');
  const [codeLanguage, setCodeLanguage] = useState(existingLesson?.codeLanguage || 'python');
  const [codeSnippet, setCodeSnippet] = useState(existingLesson?.codeSnippet || '');
  const [attachments, setAttachments] = useState<LessonAttachment[]>(
    existingLesson?.attachments || [],
  );
  const [quiz, setQuiz] = useState<QuizQuestion[]>(existingLesson?.quiz || []);

  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadingName, setUploadingName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setErrorMsg('');
    for (const file of files) {
      setUploadingName(file.name);
      setUploadProgress(5);
      try {
        const attachment = await uploadLocalFile(courseId, file, (pct) => setUploadProgress(pct));
        setAttachments((prev) => [...prev, attachment]);
        showToast(`Attached "${file.name}".`, 'success');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
      }
    }
    setUploadProgress(null);
    setUploadingName('');
    e.target.value = '';
  };

  const addQuizQuestion = () => {
    setQuiz((prev) => [
      ...prev,
      {
        id: sanitizeId(`q_${Date.now()}_${prev.length}`),
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        explanation: '',
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setErrorMsg('Lesson title must be at least 3 characters.');
      return;
    }
    if (summary.trim().length < 4) {
      setErrorMsg('Please enter a brief lesson summary.');
      return;
    }

    const validQuiz = quiz.filter(
      (q) => q.question.trim().length > 0 && q.options.filter((o) => o.trim().length > 0).length >= 2,
    );

    setSaving(true);
    try {
      const savedId = await saveLesson({
        id: existingLesson?.id,
        courseId,
        order: existingLesson?.order ?? nextOrder,
        title: title.trim(),
        summary: summary.trim(),
        durationMinutes: Math.max(5, Number(durationMinutes) || 20),
        mediaType,
        markdownContent: markdownContent.trim(),
        videoUrl: videoUrl.trim() || undefined,
        audioUrl: audioUrl.trim() || undefined,
        externalUrl: externalUrl.trim() || undefined,
        codeLanguage: codeSnippet.trim() ? codeLanguage.trim() : undefined,
        codeSnippet: codeSnippet.trim() || undefined,
        attachments,
        quiz: validQuiz,
      });
      if (savedId) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-editor-title"
    >
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-md max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between sticky top-0 bg-[#FFFFFF] z-10">
          <h2 id="lesson-editor-title" className="text-sm font-semibold text-[#222222]">
            {existingLesson ? 'Edit Lesson' : 'Add Lesson'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lesson editor"
            className="p-1 text-[#6B7280] hover:text-[#222222] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="lesson-title" className="block text-xs font-medium text-[#222222] mb-1">
                Lesson Title
              </label>
              <input
                id="lesson-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-md focus:outline-none focus:border-[#165B3C]"
              />
            </div>

            <div>
              <label htmlFor="lesson-media-type" className="block text-xs font-medium text-[#222222] mb-1">
                Format
              </label>
              <select
                id="lesson-media-type"
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as MediaType)}
                className="w-full px-2.5 py-1.5 text-sm border border-[#E5E7EB] rounded-md bg-[#FFFFFF]"
              >
                <option value="markdown">Markdown Notes</option>
                <option value="video">Video</option>
                <option value="audio">Audio</option>
                <option value="document">PDF / Slides</option>
                <option value="link">External Resource</option>
                <option value="quiz">Quiz / Exercise</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="lesson-summary" className="block text-xs font-medium text-[#222222] mb-1">
                Summary
              </label>
              <input
                id="lesson-summary"
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-md focus:outline-none focus:border-[#165B3C]"
              />
            </div>
            <div>
              <label htmlFor="lesson-duration" className="block text-xs font-medium text-[#222222] mb-1">
                Duration (min)
              </label>
              <input
                id="lesson-duration"
                type="number"
                min={5}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3 py-1.5 text-sm tabular-nums border border-[#E5E7EB] rounded-md"
              />
            </div>
          </div>

          <div>
            <label htmlFor="lesson-md" className="block text-xs font-medium text-[#222222] mb-1">
              Markdown Notes
            </label>
            <textarea
              id="lesson-md"
              rows={4}
              value={markdownContent}
              onChange={(e) => setMarkdownContent(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-md focus:outline-none focus:border-[#165B3C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="lesson-video" className="block text-xs font-medium text-[#222222] mb-1">
                Video URL
              </label>
              <input
                id="lesson-video"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/embed/..."
                className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="lesson-audio" className="block text-xs font-medium text-[#222222] mb-1">
                Audio URL
              </label>
              <input
                id="lesson-audio"
                type="url"
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="lesson-link" className="block text-xs font-medium text-[#222222] mb-1">
                External Link
              </label>
              <input
                id="lesson-link"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
              />
            </div>
          </div>

          {/* Code Snippet (monospace strictly for code) */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="lesson-code-lang" className="block text-xs font-medium text-[#222222] mb-1">
                Language
              </label>
              <input
                id="lesson-code-lang"
                type="text"
                value={codeLanguage}
                onChange={(e) => setCodeLanguage(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
              />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="lesson-code" className="block text-xs font-medium text-[#222222] mb-1">
                Code Example
              </label>
              <textarea
                id="lesson-code"
                rows={3}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-[#E5E7EB] rounded-md"
              />
            </div>
          </div>

          {/* Local PC File Upload */}
          <div className="p-3.5 bg-[#F7F7F7] border border-dashed border-[#E5E7EB] rounded-md space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#222222]">Attach Local PC Files</p>
                <p className="text-xs text-[#6B7280]">
                  PDF, slides, images, audio, video, or code files (max 25 MB).
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#222222] hover:bg-[#333333] rounded-md cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose Files</span>
                <input
                  type="file"
                  multiple
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />
              </label>
            </div>

            {uploadProgress !== null && (
              <div className="text-xs text-[#6B7280] tabular-nums">
                Uploading {uploadingName} ({uploadProgress}%)
              </div>
            )}

            {attachments.length > 0 && (
              <div className="space-y-1.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="px-3 py-1.5 bg-[#FFFFFF] border border-[#E5E7EB] rounded-md flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Paperclip className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                      <span className="font-medium text-[#222222] truncate">{att.fileName}</span>
                      <span className="text-[#6B7280] tabular-nums shrink-0">
                        ({formatFileSize(att.sizeBytes)})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                      }
                      aria-label={`Remove ${att.fileName}`}
                      className="text-[#6B7280] hover:text-red-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quiz Builder */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#222222]">
                Quiz Questions ({quiz.length})
              </span>
              <button
                type="button"
                onClick={addQuizQuestion}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>
            {quiz.map((q, qi) => (
              <div
                key={q.id}
                className="p-3 bg-[#F7F7F7] border border-[#E5E7EB] rounded-md space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={q.question}
                    onChange={(e) =>
                      setQuiz((prev) =>
                        prev.map((item, idx) =>
                          idx === qi ? { ...item, question: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder={`Question ${qi + 1}`}
                    className="flex-1 px-2.5 py-1 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => setQuiz((prev) => prev.filter((_, idx) => idx !== qi))}
                    aria-label={`Remove question ${qi + 1}`}
                    className="p-1 text-[#6B7280] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name={`correct-${q.id}`}
                        checked={q.correctIndex === oi}
                        onChange={() =>
                          setQuiz((prev) =>
                            prev.map((item, idx) =>
                              idx === qi ? { ...item, correctIndex: oi } : item,
                            ),
                          )
                        }
                        aria-label={`Mark option ${oi + 1} as correct`}
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) =>
                          setQuiz((prev) =>
                            prev.map((item, idx) => {
                              if (idx !== qi) return item;
                              const nextOpts = [...item.options];
                              nextOpts[oi] = e.target.value;
                              return { ...item, options: nextOpts };
                            }),
                          )
                        }
                        placeholder={`Option ${oi + 1}`}
                        className="flex-1 px-2 py-1 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded"
                      />
                    </div>
                  ))}
                </div>
                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) =>
                    setQuiz((prev) =>
                      prev.map((item, idx) =>
                        idx === qi ? { ...item, explanation: e.target.value } : item,
                      ),
                    )
                  }
                  placeholder="Explanation shown after checking answer"
                  className="w-full px-2.5 py-1 text-xs bg-[#FFFFFF] border border-[#E5E7EB] rounded-md"
                />
              </div>
            ))}
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-[#6B7280] bg-[#FFFFFF] border border-[#E5E7EB] rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadProgress !== null}
              className="px-4 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 rounded-md cursor-pointer"
            >
              {saving ? 'Saving...' : existingLesson ? 'Save Lesson' : 'Publish Lesson'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
