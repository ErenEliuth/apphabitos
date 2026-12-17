'use client';

import { useEffect, useState } from 'react';

/**
 * Intro de arranque de ~2 s: logo + nombre sobre fondo blanco.
 * Solo se muestra en la primera apertura de la sesion: el script inline del
 * layout marca html[data-splash="1"] (y recuerda la visita en sessionStorage)
 * antes del primer pintado. Sin JS, una animacion CSS de respaldo la oculta
 * sola a los 2 s. Con prefers-reduced-motion el script no la activa.
 */
export default function SplashIntro() {
  const [visible, setVisible] = useState(true);
  const [saliendo, setSaliendo] = useState(false);

  useEffect(() => {
    if (!document.documentElement.dataset.splash) {
      // Sin marca en <html> el CSS ya lo mantiene oculto; se desmonta en el siguiente tick
      const t = setTimeout(() => setVisible(false), 0);
      return () => clearTimeout(t);
    }

    const tSalida = setTimeout(() => setSaliendo(true), 1700);
    const tFin = setTimeout(() => {
      delete document.documentElement.dataset.splash;
      setVisible(false);
    }, 2000);
    return () => {
      clearTimeout(tSalida);
      clearTimeout(tFin);
    };
  }, []);

  if (!visible) return null;

  const cerrar = () => {
    delete document.documentElement.dataset.splash;
    setVisible(false);
  };

  return (
    <div
      id="splash-intro"
      role="presentation"
      onClick={cerrar}
      className={`fixed inset-0 z-[100] flex-col items-center justify-center bg-white transition-opacity duration-300 ${
        saliendo ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex animate-splash-tile items-center justify-center rounded-[28px] bg-primary shadow-[0_16px_40px_rgba(16,185,129,0.35)] h-24 w-24">
        <svg viewBox="0 0 100 100" className="h-16 w-16" aria-hidden="true">
          <path
            d="M22 53 L41 70 L78 30"
            fill="none"
            stroke="#ffffff"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-splash-check"
            style={{ strokeDasharray: 80, strokeDashoffset: 80 }}
          />
        </svg>
      </div>
      <p className="mt-5 animate-splash-name text-[26px] font-semibold tracking-[-0.02em] text-ink">
        AppHabitos
      </p>
      <p className="mt-1 animate-splash-name text-[14px] text-muted [animation-delay:250ms]">
        Tus hábitos, paso a paso
      </p>
    </div>
  );
}
