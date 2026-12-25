const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const MARKS = {
  stop: <rect x="14" y="14" width="20" height="20" rx="5" />,
  dots: <><circle cx="12" cy="24" r="4.5" /><circle cx="24" cy="24" r="4.5" /><circle cx="36" cy="24" r="4.5" /></>,
  type: <path fillRule="evenodd" d="M9 11h30a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V16a5 5 0 0 1 5-5Zm1 7v4h4v-4h-4Zm8 0v4h4v-4h-4Zm8 0v4h4v-4h-4Zm8 0v4h4v-4h-4ZM14 27v4h20v-4H14Z" />,
  gear: <><path fillRule="evenodd" d="M24 10a14 14 0 1 0 0 28 14 14 0 0 0 0-28Zm0 8.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="20" y="4.5" width="8" height="10" rx="2.6" transform={`rotate(${a} 24 24)`} />)}</>,
  close: <path d="M12 12l24 24M36 12 12 36" {...line} strokeWidth={6} />,
  bars: <path d="M8 21v6M16 13v22M24 7v34M32 15v18M40 21v6" {...line} />,
  captions: <path fillRule="evenodd" d="M9 9h30a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5Zm2 19v5h15v-5H11Zm19 0v5h7v-5h-7ZM11 19v5h7v-5h-7Zm11 0v5h15v-5H22Z" />,
  clock: <path fillRule="evenodd" d="M24 5a19 19 0 1 0 0 38 19 19 0 0 0 0-38Zm-2.5 9h5v8.8l6.6 4-2.6 4.3-9-5.5V14Z" />,
  bin: <path d="M19 5h10l2 4h8a2 2 0 0 1 2 2v3H7v-3a2 2 0 0 1 2-2h8l2-4ZM10 18h28l-2 21.4a4 4 0 0 1-4 3.6H16a4 4 0 0 1-4-3.6L10 18Z" />,
  shield: <path fillRule="evenodd" d="m24 4 16 6v12c0 10-7 17-16 22C15 39 8 32 8 22V10l16-6Zm-2.6 27.2 12.9-12.9-3.5-3.5-9.4 9.4-4.2-4.2-3.5 3.5 7.7 7.7Z" />,
  code: <path d="M15 13 5 24l10 11M33 13l10 11-10 11M28 8l-8 32" {...line} />,
  mute: <><path d="M17 13a7 7 0 0 1 14 0v11a7 7 0 0 1-14 0V13Z" /><path d="M10 24a14 14 0 0 0 28 0M24 38v5M8 6l32 36" {...line} strokeWidth={4.5} /></>,
  alert: <path fillRule="evenodd" d="M9 6h30a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H25l-10 8v-8H9a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5Zm12.2 4.5 1 12.5h3.6l1-12.5h-5.6Zm2.8 15a2.9 2.9 0 1 0 0 5.8 2.9 2.9 0 0 0 0-5.8Z" />,
} as const;
/** Picture icons from our own sheet for children, and plain marks for controls. Always decorative: the button carries the name. */
export function Icon({ name }: { name: string }) {
  if (name in MARKS) return <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">{MARKS[name as keyof typeof MARKS]}</svg>;
  // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; an optimiser hop would only add delay
  return <img src={`/icons/${name}.webp`} alt="" width={96} height={96} draggable={false} />;
}
