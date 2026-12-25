import type { Metadata } from 'next';
import Link from 'next/link';
import { Film, Slides } from '@/components/Film';
import css from '@/components/guide.module.css';

export const metadata: Metadata = { title: 'How it works', description: 'Pobbo & Pals in under three minutes, with the slides.', openGraph: { type: 'video.other', siteName: 'Pobbo & Pals', images: [{ url: '/film/poster.jpg', width: 1920, height: 1080, alt: 'Pobbo, Ziggy and Snoozle: cartoons that finally talk back' }] } };
export default function Page() {
  return (
    <main className={css.guide}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header className={css.top}><Link href="/"><img src="/logo/logo.svg" alt="Pobbo & Pals, home" width={893} height={162} /></Link></header>
      <div className={css.film}>
        <h1>How it works</h1>
        <Film eager />
        <p>Recorded from the real app. The child’s voice is synthetic.</p>
      </div>
      <div className={css.go}><Link href="/">Play</Link><Slides className={css.links} /></div>
    </main>
  );
}
