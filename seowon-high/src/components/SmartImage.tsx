'use client';

import { useState, type ReactNode } from 'react';

// Remember failures across mounts so a missing file doesn't flash on every line.
const failed = new Set<string>();
// Folders where something was missing: while a sibling loads, show the placeholder
// instead of a blank gap (art usually arrives folder by folder).
const failedDirs = new Set<string>();
const dirOf = (src: string) => src.slice(0, src.lastIndexOf('/'));

interface Props {
  src: string;
  alt: string;
  className?: string;
  /** Rendered when the file is missing or fails to load. */
  fallback: ReactNode;
}

type Status = 'loading' | 'ok' | 'error';
const initial = (src: string): Status => (failed.has(src) ? 'error' : 'loading');

/** <img> that swaps to a placeholder when the asset doesn't exist yet. */
export default function SmartImage({ src, alt, className, fallback }: Props) {
  const [state, setState] = useState<{ src: string; status: Status }>(() => ({ src, status: initial(src) }));
  // Reset during render when the source changes (no flash of the old status).
  let status = state.status;
  if (state.src !== src) {
    status = initial(src);
    setState({ src, status });
  }

  if (status === 'error') return <>{fallback}</>;
  const showFallbackWhileLoading = status === 'loading' && failedDirs.has(dirOf(src));
  return (
    <>
      {showFallbackWhileLoading && fallback}
      {/* Plain <img>: art can live in /public or on a CDN without next/image config. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`${className ?? ''} transition-opacity duration-300 ${status === 'ok' ? 'opacity-100' : 'opacity-0'}`}
        onLoad={() => setState({ src, status: 'ok' })}
        onError={() => {
          failed.add(src);
          failedDirs.add(dirOf(src));
          setState({ src, status: 'error' });
        }}
      />
    </>
  );
}
