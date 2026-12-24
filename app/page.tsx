import Link from 'next/link';
import { Home } from '@/components/Home';
import { Colours, Feelings, Stories } from '@/components/Show';
import css from '@/components/landing.module.css';

const REPO = 'https://github.com/Sohaib-Sarwar/pobbo-and-pals';
export default function Page() {
  return (
    <main>
      <Home />
      <div className={css.page}>
        <Feelings /><Colours /><Stories />
        <section className={css.parents} id="grown-ups"><div>
          <h2>Built so a parent can say yes.</h2>
          <ol className={css.steps}>
            <li><b>It hears words, not a recording</b><p>The browser turns speech into text. Our server never receives any sound.</p></li>
            <li><b>An open-source AI answers</b><p>Phone numbers, emails and addresses are hidden first, when we spot them. The model is public, with an Apache 2.0 licence.</p></li>
            <li><b>Every sentence is checked</b><p>A reply is tested against our child-safety rules before it is spoken. Serious worries get a kind, fixed answer that points to a grown-up.</p></li>
          </ol>
          <p className={css.plain}>No account. No adverts. No saved conversations. Pals always say they are pretend, and like any AI they can make mistakes, so please stay nearby.</p>
          <p className={css.links}><Link href="/grown-ups">Read the grown-ups’ guide</Link><a href={REPO}>See the code on GitHub</a></p>
          <div className={css.foot}><span>Pobbo & Pals. Original characters.</span><span>AI: Qwen by Alibaba, Apache 2.0. Voice: Kokoro, Apache 2.0.</span></div>
        </div></section>
      </div>
    </main>
  );
}
