import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({ size = 'md', showTagline = false }: BrandLogoProps) {
  const textSize =
    size === 'sm'
      ? 'text-[16px]'
      : size === 'lg'
        ? 'text-[23px]'
        : 'text-[18px]';

  return (
    <span className="inline-flex flex-col leading-none select-none whitespace-nowrap shrink-0">
      <span className={`font-display font-semibold tracking-[-0.02em] ${textSize}`}>
        <span className="text-[#165B3C]">AH</span>{' '}
        <span className="text-[#171715]">Academy</span>
      </span>
      {showTagline && (
        <span className="text-[10px] font-sans font-medium tracking-wide text-[#62605B] mt-0.5">
          PFEL Learning Hub
        </span>
      )}
    </span>
  );
}
