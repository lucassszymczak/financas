import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * O bloco de taxas e fita é um só, com um só estado de filtro, mas muda de lugar: abaixo do topo na
 * maioria das telas, e logo depois dos indicadores na tela Hoje do celular (para não competir com o número).
 */
export const BlocoFitaCtx = createContext<ReactNode>(null);
export const useBlocoFita = () => useContext(BlocoFitaCtx);

const CONSULTA_CELULAR = '(max-width: 1020px)';

/** true até 1020 px (o mesmo corte do CSS para o layout de celular). */
export function useCelular(): boolean {
  const [celular, setCelular] = useState(() => window.matchMedia?.(CONSULTA_CELULAR).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.(CONSULTA_CELULAR);
    if (!mq) return;
    const f = () => setCelular(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return celular;
}

/** true depois que a página rolou um pouco (o topo do celular ganha o vidro). */
export function useRolou(): boolean {
  const [rolou, setRolou] = useState(() => window.scrollY > 4);
  useEffect(() => {
    const f = () => setRolou(window.scrollY > 4);
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  return rolou;
}
