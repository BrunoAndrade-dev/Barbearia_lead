'use client';
import { useState } from 'react';

export function AntesDepois() {
  const [x, setX] = useState(50);
  return (
    <div className="comp">
      <div className="sp sA" />
      <div className="depois" style={{ clipPath: `inset(0 0 0 ${x}%)` }}><div className="sp sB" /></div>
      <div className="linha" aria-hidden="true" style={{ left: `${x}%` }}><div>
        <svg width="30" height="16" viewBox="0 0 30 16" fill="none" stroke="#17191b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2 2 8l6 6M22 2l6 6-6 6" /></svg>
      </div></div>
      <span style={{ left: 22 }}>Antes</span><span style={{ right: 22 }}>Depois</span>
      <input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} aria-label="Comparar antes e depois" />
    </div>
  );
}
