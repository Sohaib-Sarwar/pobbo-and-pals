import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import css from '@/components/guide.module.css';
import { SettingsButton } from '@/components/Settings';

export const metadata: Metadata = { title: 'For grown-ups', description: 'How Pobbo & Pals keeps your child safe and private, in four lines.' };
const FACTS = [['mute', 'Words, not recordings', 'The browser turns speech into text.'], ['shield', 'Every reply is checked', 'Worries always lead to a trusted grown-up.'], ['bin', 'We save nothing', 'No account, adverts or stored chats.'], ['alert', 'It can be wrong', 'It is an AI. Please stay nearby.']] as const;
export default function Page() {
  return (
    <main className={css.guide}>
      {/* eslint-disable @next/next/no-img-element */}
      <header className={css.top}><Link href="/"><img src="/logo/logo.svg" alt="Pobbo & Pals, home" width={893} height={162} /></Link><SettingsButton /></header>
      <div className={css.head}><h1>Safe to say yes.</h1><img src="/pals/pobbo-poster.webp" alt="" width={720} height={792} /></div>
      <ul className={css.facts}>{FACTS.map(([icon, title, text]) => <li key={icon}><Icon name={icon} /><b>{title}</b><span>{text}</span></li>)}</ul>
      <div className={css.go}><SettingsButton>Settings</SettingsButton><Link href="/">Play</Link></div>
      <details className={css.more}><summary>Who gets the words?</summary><dl>
        <dt>Listening</dt><dd>On computers, nobody: speech becomes text on the device. On phones, and in the first minutes while that loads, the browser’s maker does it. In Chrome, that is Google.</dd>
        <dt>Answering</dt><dd>Our server, for a moment, then Groq. If Groq is busy, Cloudflare. Phone numbers, emails and addresses are hidden first when we spot them. Groq and Cloudflare have their own terms.</dd>
        <dt>Speaking</dt><dd>Your own device, though some browsers use their maker’s online voice.</dd>
        <dt>Copy me</dt><dd>Nobody. The sound is played back once, then dropped.</dd>
      </dl></details>
      <details className={css.more}><summary>What is it made of?</summary><dl>
        <dt>AI</dt><dd><a href="https://huggingface.co/Qwen">Qwen 3.8 27B</a> by Alibaba, with gpt-oss by OpenAI and Gemma 4 by Google as backups. All are open, Apache 2.0.</dd>
        <dt>Voice</dt><dd><a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro-82M</a>, Apache 2.0. Phones use their own voice for new sentences.</dd>
        <dt>Listening</dt><dd><a href="https://huggingface.co/onnx-community/moonshine-base-ONNX">Moonshine Base</a>, MIT.</dd>
        <dt>Pals</dt><dd>Original characters, drawn with an image generator and brought to life in code.</dd>
        <dt>Code</dt><dd><a href="https://github.com/Sohaib-Sarwar/pobbo-and-pals">Open on GitHub</a>.</dd>
      </dl></details>
    </main>
  );
}
