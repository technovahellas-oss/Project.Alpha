import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  categoryName?: string;
  className?: string;
}

/**
 * Resilient product/category imagery honoring the Zero-Broken-Image Policy.
 * Renders a restrained architectural studio frame if an image slot is empty
 * or fails to load.
 */
export function ProductImage({
  src,
  alt,
  categoryName = 'Project Alpha',
  className = 'w-full h-full object-cover',
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F2F2EF] via-[#ECECE7] to-[#E2E2DC] px-6 text-center select-none"
        role="img"
        aria-label={alt}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="text-[#575752] mb-3"
        >
          <rect x="4" y="4" width="28" height="28" stroke="currentColor" strokeWidth="1" />
          <circle cx="18" cy="18" r="7" stroke="currentColor" strokeWidth="1" />
          <line x1="4" y1="32" x2="32" y2="4" stroke="currentColor" strokeWidth="0.75" opacity="0.5" />
        </svg>
        <span className="text-[11px] tracking-[0.16em] text-[#575752] uppercase">
          {categoryName}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
