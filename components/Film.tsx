'use client';
import { useState } from 'react';
import css from './film.module.css';

/** The demo film. Until somebody presses play, only the picture is loaded. */
export function Film({ eager = false }: { eager?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <div className={css.film}>
      {on ? (
        <video controls playsInline autoPlay poster="/film/poster.webp" width={1920} height={1080}>
          <source src="/film/pobbo-and-pals.mp4" type="video/mp4" />
          <track kind="captions" src="/film/pobbo-and-pals.vtt" srcLang="en" label="English" />
        </video>
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label="Play the video">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/film/poster.webp" alt="" width={1920} height={1080} loading={eager ? 'eager' : 'lazy'} decoding="async" />
          <span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.6c0-1.2 1.3-1.9 2.3-1.3l9 6.4c.9.6.9 2 0 2.6l-9 6.4c-1 .6-2.3-.1-2.3-1.3z" /></svg></span>
        </button>
      )}
    </div>
  );
}
/** The slides, to read or to download. */
export const Slides = ({ className }: { className?: string }) => <div className={className}><a href="/film/pobbo-and-pals.pdf">Slides</a><a href="/film/pobbo-and-pals.pptx" download>PowerPoint</a></div>;
