import React, { useState } from 'react';
import { X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { CURATED_COURSE_THUMBNAILS } from '../data/seedData';
import { KNOWLEDGE_LEVELS, type Course, type KnowledgeLevel } from '../types/kagglearn';
import { validateCourseInput } from '../utils/logic';

interface CourseEditorModalProps {
  existingCourse?: Course | null;
  onClose: () => void;
  onSaved?: (courseId: string) => void;
}

export function CourseEditorModal({
  existingCourse,
  onClose,
  onSaved,
}: CourseEditorModalProps) {
  const { saveCourse } = usePlatform();

  const [title, setTitle] = useState(existingCourse?.title || '');
  const [subtitle, setSubtitle] = useState(existingCourse?.subtitle || '');
  const [description, setDescription] = useState(existingCourse?.description || '');
  const [objectivesText, setObjectivesText] = useState(
    (existingCourse?.objectives || []).join('\n'),
  );
  const [level, setLevel] = useState<KnowledgeLevel>(existingCourse?.level || 'Beginner');
  const [category, setCategory] = useState(existingCourse?.category || 'Data Science');
  const [thumbnailUrl, setThumbnailUrl] = useState(
    existingCourse?.thumbnailUrl || CURATED_COURSE_THUMBNAILS[0].url,
  );
  const [estimatedHours, setEstimatedHours] = useState(String(existingCourse?.estimatedHours || 6));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hoursNum = Number(estimatedHours);
    const validation = validateCourseInput({
      title,
      subtitle,
      description,
      estimatedHours: hoursNum,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const objectives = objectivesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const savedId = await saveCourse({
        id: existingCourse?.id,
        title: title.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        objectives,
        level,
        category: category.trim() || 'Data Science',
        thumbnailUrl: thumbnailUrl.trim(),
        estimatedHours: hoursNum,
        published: true,
      });
      if (savedId) {
        onSaved?.(savedId);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-editor-title"
    >
      <div className="bg-[#FFFFFF] border border-[#E5E3DC] rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E5E3DC] flex items-center justify-between">
          <h2 id="course-editor-title" className="font-display text-base font-semibold text-[#171715]">
            {existingCourse ? 'Edit Course' : 'New Course'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course editor"
            className="p-1 text-[#62605B] hover:text-[#171715] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div>
            <label htmlFor="course-title" className="block text-xs font-medium text-[#171715] mb-1">
              Course Title
            </label>
            <input
              id="course-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Time Series Forecasting"
              className="w-full px-3 py-1.5 text-sm border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
            />
            {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="course-level" className="block text-xs font-medium text-[#171715] mb-1">
                Level
              </label>
              <select
                id="course-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as KnowledgeLevel)}
                className="w-full px-2.5 py-1.5 text-sm border border-[#E5E3DC] rounded-md bg-[#FFFFFF]"
              >
                {KNOWLEDGE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="course-category" className="block text-xs font-medium text-[#171715] mb-1">
                Category
              </label>
              <input
                id="course-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
              />
            </div>
            <div>
              <label htmlFor="course-hours" className="block text-xs font-medium text-[#171715] mb-1">
                Hours
              </label>
              <input
                id="course-hours"
                type="number"
                min={1}
                max={200}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="w-full px-3 py-1.5 text-sm tabular-nums border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
              />
              {errors.estimatedHours && (
                <p className="text-xs text-red-600 mt-1">{errors.estimatedHours}</p>
              )}
            </div>
          </div>

          {/* Course Cover Thumbnail Picker */}
          <div className="space-y-2">
            <label htmlFor="course-thumb-url" className="block text-xs font-medium text-[#171715]">
              Course Cover Thumbnail
            </label>
            <div className="grid grid-cols-4 gap-2">
              {CURATED_COURSE_THUMBNAILS.map((opt) => {
                const selected = thumbnailUrl === opt.url;
                return (
                  <button
                    key={opt.url}
                    type="button"
                    onClick={() => setThumbnailUrl(opt.url)}
                    className={`relative aspect-[4/3] rounded-md overflow-hidden border transition-all cursor-pointer ${
                      selected
                        ? 'border-[#165B3C] ring-2 ring-[#165B3C]/25'
                        : 'border-[#E5E3DC] opacity-80 hover:opacity-100'
                    }`}
                    title={opt.label}
                  >
                    <img
                      src={opt.url}
                      alt={opt.label}
                      className="w-full h-full object-cover scale-[1.12]"
                    />
                  </button>
                );
              })}
            </div>
            <input
              id="course-thumb-url"
              type="text"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="/assets/courses/python-pipelines.jpg or https://..."
              className="w-full px-3 py-1.5 text-xs border border-[#E5E3DC] rounded-md text-[#62605B] focus:outline-none focus:border-[#165B3C]"
            />
          </div>

          <div>
            <label htmlFor="course-subtitle" className="block text-xs font-medium text-[#171715] mb-1">
              Short Summary
            </label>
            <input
              id="course-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Concise one-line description."
              className="w-full px-3 py-1.5 text-sm border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
            />
            {errors.subtitle && <p className="text-xs text-red-600 mt-1">{errors.subtitle}</p>}
          </div>

          <div>
            <label htmlFor="course-desc" className="block text-xs font-medium text-[#171715] mb-1">
              Overview
            </label>
            <textarea
              id="course-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
            />
            {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
          </div>

          <div>
            <label htmlFor="course-objectives" className="block text-xs font-medium text-[#171715] mb-1">
              Learning Objectives (one per line)
            </label>
            <textarea
              id="course-objectives"
              rows={3}
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
              placeholder="Build clean validation pipelines&#10;Measure model calibration with Brier score"
              className="w-full px-3 py-1.5 text-sm border border-[#E5E3DC] rounded-md focus:outline-none focus:border-[#165B3C]"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-[#E5E3DC]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-[#62605B] bg-[#FFFFFF] border border-[#E5E3DC] hover:bg-[#FAF9F6] rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 rounded-md cursor-pointer"
            >
              {saving ? 'Saving...' : existingCourse ? 'Save Changes' : 'Create Course'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
