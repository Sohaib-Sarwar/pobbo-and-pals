import Link from 'next/link';
import { Film, Slides } from '@/components/Film';
import { Home } from '@/components/Home';
import { Icon } from '@/components/Icon';
import { TryIt } from '@/components/Show';
import css from '@/components/landing.module.css';

const FACTS = [['mute', 'No recordings'], ['shield', 'Replies checked'], ['bin', 'We save nothing'], ['code', 'Open-source AI']] as const;
export default function Page() {
  return (
    <main>
      <Home />
      <div className={css.page}>
        <TryIt />
        <section id="how" className={css.watch} aria-labelledby="watch"><div><h2 id="watch">How it works</h2><Slides className={css.slides} /></div><Film /></section>
        <footer className={css.foot}><div><ul className={css.facts}>{FACTS.map(([icon, text]) => <li key={icon}><Icon name={icon} />{text}</li>)}</ul><nav aria-label="More"><Link href="/grown-ups">For grown-ups</Link><a href="#how">How it works</a><a href="https://github.com/Sohaib-Sarwar/pobbo-and-pals">GitHub</a></nav></div></footer>
      </div>
    </main>
  );
}
