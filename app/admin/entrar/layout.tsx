import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { DEMO } from '@/lib/marca';

export default function Layout({ children }: { children: ReactNode }) {
  if (DEMO) redirect('/admin');
  return children;
}
