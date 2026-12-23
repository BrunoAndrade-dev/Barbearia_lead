import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import type { ReactNode } from 'react';
import { DEMO, MARCA } from '@/lib/marca';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--fonte' });

export const metadata: Metadata = {
  title: MARCA.nome,
  description: MARCA.descricao,
  robots: DEMO ? { index: false } : undefined,
};
export const viewport: Viewport = { themeColor: '#ffffff' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR" className={archivo.variable}><body>{children}</body></html>;
}
