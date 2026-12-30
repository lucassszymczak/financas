import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Lê todos os CSS de src/styles (sem comentários) e devolve as declarações com o número da linha. */
function declaracoes(propriedade: RegExp): { arquivo: string; linha: number; valor: string }[] {
  const pasta = new URL('.', import.meta.url);
  const r: { arquivo: string; linha: number; valor: string }[] = [];
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.css'))) {
    const texto = readFileSync(new URL(arquivo, pasta), 'utf8');
    texto.split('\n').forEach((l, i) => {
      // Exceção inevitável, marcada no próprio CSS com o motivo.
      if (l.includes('/* fora da grade:')) return;
      const semComentario = l.replace(/\/\*.*?\*\//g, '');
      const m = semComentario.match(propriedade);
      if (m) r.push({ arquivo, linha: i + 1, valor: m[1]!.trim() });
    });
  }
  return r;
}

describe('grade de 8 pontos', () => {
  it('padding, margin e gap usam só os tokens --e-*, 0, auto ou a área segura', () => {
    const fora = declaracoes(/^\s*(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z-]+)?:\s*([^;]+);/).filter((d) => {
      const resto = d.valor
        .replace(/var\(--e-[123468]\)/g, '')
        .replace(/env\([^)]*\)/g, '')
        .replace(/\b(auto|inherit|max|calc)\b/g, '');
      return /\d/.test(resto.replace(/(^|[\s(,+])0(?=$|[\s),])/g, '$1'));
    });
    expect(fora.map((d) => `${d.arquivo}:${d.linha} ${d.valor}`)).toEqual([]);
  });
  it('os tokens de espaço são múltiplos de 8', () => {
    const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
    for (const [n, v] of [
      ['1', 8],
      ['2', 16],
      ['3', 24],
      ['4', 32],
      ['6', 48],
      ['8', 64],
    ])
      expect(tokens).toContain(`--e-${n}: ${v}px;`);
  });
});

describe('escala de fonte de telas', () => {
  it('font-size só usa os 4 tokens (72, 28, 16 e 13 px)', () => {
    const fora = declaracoes(/font-size:\s*([^;]+);/).filter((d) => !/^var\(--t-(numero|titulo|texto|rotulo)\)$/.test(d.valor));
    expect(fora.map((d) => `${d.arquivo}:${d.linha} ${d.valor}`)).toEqual([]);
  });
  it('os tokens têm os tamanhos e alturas de linha combinados, e os antigos saíram', () => {
    const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
    for (const [t, a, v] of [
      ['numero', '72px', '72px'],
      ['titulo', '28px', '32px'],
      ['texto', '16px', '24px'],
      ['rotulo', '13px', '16px'],
    ]) {
      expect(tokens).toContain(`--t-${t}: ${a};`);
      expect(tokens).toContain(`--a-${t}: ${v};`);
    }
    expect(tokens).not.toMatch(/--t-(xs|sm|md|lg|xl|2xl):/);
  });
});
