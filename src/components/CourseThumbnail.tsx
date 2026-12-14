import React, { useState } from 'react';
import { SEED_COURSE_IMAGES } from '../data/seedData';

const FALLBACK_ARTWORKS = [
  SEED_COURSE_IMAGES.pythonDs,
  SEED_COURSE_IMAGES.mlSystems,
  SEED_COURSE_IMAGES.distributedSql,
  SEED_COURSE_IMAGES.appliedNlp,
];

export function resolveCourseThumbnail(courseId: string, thumbnailUrl?: string): string {
  if (thumbnailUrl && thumbnailUrl.trim()) {
    return thumbnailUrl.trim();
  }
  let hash = 0;
  for (let i = 0; i < courseId.length; i++) {
    hash = (hash * 31 + courseId.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_ARTWORKS[hash % FALLBACK_ARTWORKS.length];
}

interface CourseThumbnailProps {
  courseId: string;
  title: string;
  thumbnailUrl?: string;
  className?: string;
  topKicker?: string;
  bottomCaption?: string;
  interactive?: boolean;
}

export function CourseThumbnail({
  courseId,
  title,
  thumbnailUrl,
  className = 'aspect-[16/10] w-full',
  topKicker,
  bottomCaption,
  interactive = true,
}: CourseThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const src = resolveCourseThumbnail(courseId, thumbnailUrl);

  return (
    <div
      className={`relative overflow-hidden bg-[#ECEAE2] select-none ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover scale-[1.12] ${
            interactive
              ? 'transition-transform duration-300 ease-out group-hover:scale-[1.17]'
              : ''
          }`}
        />
      ) : (
        <div className="w-full h-full bg-[#165B3C] flex items-end p-4">
          <span className="font-display text-sm font-medium text-[#FAF9F6] line-clamp-2">
            {title}
          </span>
        </div>
      )}

      {(topKicker || bottomCaption) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/38 via-black/5 to-black/62"
        />
      )}

      {topKicker && (
        <span className="pointer-events-none absolute top-3.5 left-4 right-4 text-left text-[12px] font-medium tracking-[-0.01em] text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] truncate">
          {topKicker}
        </span>
      )}

      {bottomCaption && (
        <p className="pointer-events-none absolute bottom-3.5 left-4 right-4 text-left text-[14px] font-medium leading-snug text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] line-clamp-2">
          {bottomCaption}
        </p>
      )}
    </div>
  );
}
