'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Traz reservas novas sem precisar recarregar. */
export function Atualizar() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 30_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
