import { useEffect, useState } from 'react';
import { useEstado } from './state';
import { ajustarContraste, misturar, textoSobre } from './lib/cor';

export type TemaEfetivo = 'claro' | 'escuro';

/** Cor da barra do navegador em cada tema (igual à do script de index.html). */
const COR_BARRA: Record<TemaEfetivo, string> = { claro: '#d3dae5', escuro: '#0e1830' };

/** Chave do tema escolhido no localStorage, lida pelo script de index.html antes do React (evita piscar). */
export const CHAVE_TEMA = 'radar.tema';

/** Fundos de cada tema (iguais aos de tokens.css), usados para calcular o contraste do destaque. */
const FUNDOS: Record<TemaEfetivo, { fundo: string; superficie: string }> = {
  claro: { fundo: '#D3DAE5', superficie: '#EEF1F5' },
  // No escuro vale o ponto mais claro do fundo (o degradê), o pior caso para o contraste.
  escuro: { fundo: '#22335A', superficie: '#1D2C50' },
};

function preferenciaSistema(): TemaEfetivo {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
}

/** Aplica tema e cor de destaque no <html>; devolve o tema em uso e a função de alternar. */
export function useTemaEfetivo(): [TemaEfetivo, () => void] {
  const { config, salvarConfig } = useEstado();
  const [sistema, setSistema] = useState<TemaEfetivo>(preferenciaSistema);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const f = () => setSistema(mq.matches ? 'escuro' : 'claro');
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  const tema: TemaEfetivo = config.tema === 'sistema' ? sistema : config.tema;

  useEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.theme = tema === 'escuro' ? 'dark' : 'light';
    const { fundo, superficie } = FUNDOS[tema];
    // O destaque precisa de contraste AA tanto no fundo quanto nos cards.
    const destaque = ajustarContraste(ajustarContraste(config.corDestaque, superficie), fundo);
    raiz.style.setProperty('--destaque', destaque);
    raiz.style.setProperty('--destaque-texto', textoSobre(destaque));
    raiz.style.setProperty('--destaque-suave', misturar(destaque, superficie, 0.85));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[tema]);
  }, [tema, config.corDestaque]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_TEMA, config.tema);
    } catch {
      // modo privado ou armazenamento cheio: na próxima abertura vale o tema do aparelho até o app carregar
    }
  }, [config.tema]);

  const alternar = () => void salvarConfig({ ...config, tema: tema === 'escuro' ? 'claro' : 'escuro' });
  return [tema, alternar];
}
