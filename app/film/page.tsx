import type { Metadata } from 'next';
import Link from 'next/link';
import css from '@/components/guide.module.css';

export const metadata: Metadata = { title: 'The film', description: 'Pobbo & Pals in three minutes, with the slides.' };
export default function Page() {
  return (
    <main className={css.guide}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header className={css.top}><Link href="/"><img src="/logo/logo.svg" alt="Pobbo & Pals, home" width={893} height={162} /></Link></header>
      <div className={css.film}>
        <h1>See them talk back.</h1>
        <video controls playsInline preload="metadata" poster="/film/poster.jpg" width={1920} height={1080}>
          <source src="/film/pobbo-and-pals.mp4" type="video/mp4" />
          <track kind="captions" src="/film/pobbo-and-pals.vtt" srcLang="en" label="English" />
        </video>
        <p>Recorded from the real app. The child’s voice is synthetic.</p>
      </div>
      <div className={css.go}><Link href="/">Play</Link><a href="/film/pobbo-and-pals.pdf">Slides</a><a href="/film/pobbo-and-pals.pptx" download>PowerPoint</a></div>
    </main>
  );
}
