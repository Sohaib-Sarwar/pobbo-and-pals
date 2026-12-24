const MARKS = {
  stop: <rect x="14" y="14" width="20" height="20" rx="5" />,
  dots: <><circle cx="12" cy="24" r="4.5" /><circle cx="24" cy="24" r="4.5" /><circle cx="36" cy="24" r="4.5" /></>,
  type: <><path fillRule="evenodd" d="M9 11h30a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V16a5 5 0 0 1 5-5Zm1 7v4h4v-4h-4Zm8 0v4h4v-4h-4Zm8 0v4h4v-4h-4Zm8 0v4h4v-4h-4ZM14 27v4h20v-4H14Z" /></>,
} as const;
/** Picture icons from our own sheet, plus two plain control marks. Always decorative: the button carries the name. */
export function Icon({ name }: { name: string }) {
  if (name in MARKS) return <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">{MARKS[name as keyof typeof MARKS]}</svg>;
  // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; an optimiser hop would only add delay
  return <img src={`/icons/${name}.webp`} alt="" width={96} height={96} draggable={false} />;
}
