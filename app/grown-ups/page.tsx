import type { Metadata } from 'next';
import Link from 'next/link';
import { ParentCorner } from '@/components/ParentCorner';
import css from '@/components/guide.module.css';

export const metadata: Metadata = { title: 'For grown-ups', description: 'What Pobbo & Pals does with your child’s voice and words, how replies are checked, and the settings you control.' };
export default function Page() {
  return (
    <main className={css.guide}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header className={css.top}><Link href="/"><img src="/logo/logo.svg" alt="Pobbo & Pals" width={893} height={162} /></Link><Link href="/">Play</Link></header>
      <div className={css.head}><h1>What you should know first.</h1><p>Pobbo, Ziggy and Snoozle are cartoon friends that listen and answer out loud. Here is what happens to your child’s words, in plain language.</p></div>
      <section><h2>Where the words go</h2><div className={css.body}><div className={css.scroll}><table>
        <thead><tr><th>Step</th><th>What happens</th><th>Who sees it</th></tr></thead>
        <tbody>
          <tr><th>Listening</th><td>The browser turns speech into text. We never receive the sound.</td><td>Your browser’s maker. In Chrome that is Google.</td></tr>
          <tr><th>Answering</th><td>The text is checked, private details we recognise are hidden, and an open-source AI writes a short reply.</td><td>Our server, for a moment, then Groq. If Groq is busy, Cloudflare.</td></tr>
          <tr><th>Speaking</th><td>The voice is made on your own device whenever it can be.</td><td>Usually nobody else. Some browsers use their maker’s online voice.</td></tr>
          <tr><th>Copy me</th><td>The sound is kept in memory, played back once and dropped.</td><td>Nobody else.</td></tr>
        </tbody></table></div><p>We do not save conversations or recordings, and our logs hold only numbers, such as how long a reply took. Groq and Cloudflare handle the text under their own terms.</p></div></section>
      <section><h2>How we keep it kind</h2><div className={css.body}><ul>
        <li>Serious topics, such as being hurt, never reach the AI. Your child hears a fixed, caring answer that says to tell a trusted grown-up.</li>
        <li>Every sentence is checked before it is spoken. If one fails, the pal changes the subject.</li>
        <li>Pals never ask for names, addresses, schools, photos or secrets, and they say they are pretend when asked.</li>
        <li>No filter is perfect, and an AI can be wrong. Please stay nearby, and treat answers as a chat, not as facts.</li>
      </ul></div></section>
      <section><h2>Settings</h2><div className={css.body}><ParentCorner /></div></section>
      <section><h2>What it is made of</h2><div className={css.body}><ul>
        <li><b>AI:</b> <a href="https://huggingface.co/Qwen">Qwen</a> 3.8 27B by Alibaba, with OpenAI’s gpt-oss-20b as the backup. Both are open models under the Apache 2.0 licence.</li>
        <li><b>Voice:</b> <a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro-82M</a>, Apache 2.0. On phones, or while it is still loading, the device’s own voice is used.</li>
        <li><b>Pals:</b> original characters. The pictures were made with an image generator, then cut and animated in code.</li>
        <li><b>Code:</b> open on <a href="https://github.com/Sohaib-Sarwar/pobbo-and-pals">GitHub</a>.</li>
      </ul></div></section>
    </main>
  );
}
