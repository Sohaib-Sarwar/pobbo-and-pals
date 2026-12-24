import { notFound } from 'next/navigation';
import { Poster } from '@/components/Poster';

export default function Page() { if (process.env.NODE_ENV === 'production') notFound(); return <Poster />; }
