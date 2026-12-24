import type { Metadata } from 'next';
import { Copy } from '@/components/Copy';
import { PALS } from '@/lib/avatar/pals';
import { PAL_IDS, type PalId } from '@/lib/types';

type Props = { params: Promise<{ pal: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => PAL_IDS.map((pal) => ({ pal }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { name } = PALS[(await params).pal as PalId]; return { title: `Copy game with ${name}` }; }
export default async function Page({ params }: Props) { const { pal } = await params; return <Copy id={pal as PalId} />; }
