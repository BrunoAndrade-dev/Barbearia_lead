'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { entrar } from '../actions';

export default function Entrar() {
  const [erro, acao, enviando] = useActionState(entrar, '');
  return (
    <div className="entrar">
      <form action={acao}>
        <h1>Área do barbeiro</h1>
        <label className="campo">E-mail<input name="email" type="email" autoComplete="username" required /></label>
        <label className="campo">Senha<input name="senha" type="password" autoComplete="current-password" required /></label>
        <p className="erro" role="alert">{erro}</p>
        <button className="b verde" style={{ minHeight: 56 }} disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <Link href="/">Voltar ao site</Link>
      </form>
    </div>
  );
}
