import type { Preco, Radar } from '../schema/radar';
import { diaMes, numero, partesValor, valorComUnidade } from './formato';

const temValor = (p: Preco) => typeof p.valor === 'number' && Number.isFinite(p.valor);

/**
 * Indicador que abre a tela Hoje: o escolhido em Configurações, se esta edição trouxer valor;
 * senão o primeiro KPI com valor; senão nenhum. Só olha a edição aberta (nunca outra).
 */
export function escolherAbertura(radar: Radar, id: string): Preco | null {
  const todos = [...radar.cotacoes, ...radar.agro];
  const escolhido = todos.find((p) => p.id === id);
  if (escolhido && temValor(escolhido)) return escolhido;
  return todos.find((p) => p.kpi && temValor(p)) ?? null;
}

/** Unidades por extenso ao lado do número grande. */
const UNIDADE_EXTENSO: Record<string, string> = { pts: 'pontos', pontos: 'pontos' };

/**
 * Número da Abertura: acima de 10.000 sem casas decimais (204.324), abaixo como nos cartões.
 * `completo` leva o valor com todas as casas, para o leitor de tela e o histórico.
 */
export function partesAbertura(valor: number, unidade?: string | null) {
  const completo = valorComUnidade(valor, unidade);
  const u = (unidade ?? '').trim();
  if (Math.abs(valor) >= 10000) {
    const n = numero(valor, 0);
    const p = partesValor(valor, unidade);
    if (UNIDADE_EXTENSO[u]) return { prefixo: '', numero: n, sufixo: UNIDADE_EXTENSO[u]!, completo };
    return { prefixo: p.prefixo, numero: p.numero.endsWith('%') ? `${n}%` : n, sufixo: p.sufixo, completo };
  }
  const p = partesValor(valor, unidade);
  return { ...p, sufixo: UNIDADE_EXTENSO[u] ?? p.sufixo, completo };
}

/**
 * Frase do dia: a primeira frase do termômetro (sem o ponto final) se couber em 60 caracteres;
 * senão "Termômetro: <tom>"; sem termômetro, "Radar de <data>". Nunca reescreve o texto do arquivo.
 */
export function fraseDoDia(radar: Radar): string {
  const t = radar.termometro;
  const texto = t?.texto?.trim();
  if (texto) {
    const primeira = texto
      .split(/(?<=[.!?])\s+/)[0]!
      .replace(/\.$/, '')
      .trim();
    if (primeira && primeira.length <= 60) return primeira;
  }
  if (t?.tom?.trim()) return `Termômetro: ${t.tom.trim()}`;
  return `Radar de ${diaMes(radar.edicao.data)}`;
}
