import type { Metadata } from 'next';
import { Talk } from '@/components/Talk';
import { PALS } from '@/lib/avatar/pals';
import { PAL_IDS, type PalId } from '@/lib/types';

type Props = { params: Promise<{ pal: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => PAL_IDS.map((pal) => ({ pal }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { name } = PALS[(await params).pal as PalId]; return { title: `Story time with ${name}` }; }
export default async function Page({ params }: Props) { const { pal } = await params; return <Talk id={pal as PalId} mode="story" />; }
