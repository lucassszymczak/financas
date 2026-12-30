/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ajustarContraste, contraste } from './cor';

/** Lê as variáveis de cada tema direto de tokens.css. */
function tokens(): Record<'light' | 'dark', Record<string, string>> {
  const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
  const bloco = (seletor: RegExp) => {
    const corpo = css.match(seletor)?.[1] ?? '';
    const v: Record<string, string> = Object.fromEntries(
      [...corpo.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]),
    );
    // Apelidos do mesmo bloco (ex.: --superficie: var(--vidro-1-solido)).
    for (const m of corpo.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)/g)) if (v[m[2]!]) v[m[1]!] = v[m[2]!]!;
    return v;
  };
  return { light: bloco(/:root\[data-theme='light'\]\s*\{([^}]*)\}/), dark: bloco(/:root\[data-theme='dark'\]\s*\{([^}]*)\}/) };
}

/** Equivalentes opacos das três camadas de vidro: tudo o que fica dentro do vidro é testado sobre eles. */
const VIDROS = ['vidro-1-solido', 'vidro-2-solido', 'vidro-3-solido'];
const sobreVidros = (texto: string): [string, string][] => VIDROS.map((v): [string, string] => [texto, v]);

/** Texto solto sobre a textura (Abertura e cabeçalho de página): só estes, sobre a base e o ponto mais claro. */
const SOBRE_FUNDO = ['texto', 'texto-mudo', 'alta', 'baixa', 'acento-texto'];

// [texto, fundo] que aparecem juntos na interface.
const PARES: [string, string][] = [
  ...SOBRE_FUNDO.map((c): [string, string] => [c, 'fundo']),
  ...['texto', 'texto-mudo', 'alta', 'baixa', 'acento-texto', 'estavel'].flatMap(sobreVidros),
  ['alta', 'positivo-fundo'],
  ['baixa', 'negativo-fundo'],
  ['aviso-texto', 'aviso-fundo'],
  ['info-texto', 'info-fundo'],
  ['perigo-texto', 'perigo-fundo'],
  ['misto-texto', 'misto-fundo'],
  ['destaque-texto', 'destaque'],
  ...['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'n0'].map((n): [string, string] => [`mapa-${n}-texto`, `mapa-${n}`]),
  // Selo e filete das editorias dentro do vidro.
  ...[
    'bancos-cooperativas',
    'mercados',
    'economia',
    'business',
    'financas-produtos',
    'agro',
    'tecnologia-energia',
    'mundo',
    'politica-regulacao',
    'outras',
  ].flatMap((e) => sobreVidros(`ed-${e}`)),
];

/** No escuro o fundo é um degradê: os textos soltos também passam no ponto mais claro. */
const PARES_ESCURO: [string, string][] = SOBRE_FUNDO.map((c): [string, string] => [c, 'fundo-claro']);

describe('contraste WCAG AA (4,5:1) nos dois temas', () => {
  const t = tokens();
  for (const tema of ['light', 'dark'] as const) {
    it.each(PARES)(`${tema}: %s sobre %s`, (a, b) => {
      const ca = t[tema][a];
      const cb = t[tema][b];
      expect(ca && cb, `${a}/${b} definidos`).toBeTruthy();
      expect(contraste(ca!, cb!)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it.each(PARES_ESCURO)('dark: %s sobre %s', (a, b) => {
    expect(contraste(t.dark[a]!, t.dark[b]!)).toBeGreaterThanOrEqual(4.5);
  });
  it('borda de campos e seletores com 3:1 sobre os equivalentes opacos e o fundo', () => {
    for (const tema of ['light', 'dark'] as const)
      for (const f of [...VIDROS, 'fundo'])
        expect(contraste(t[tema]['borda-campo']!, t[tema][f]!), `${tema} ${f}`).toBeGreaterThanOrEqual(3);
  });
  it('a faixa navy do topo saiu: não sobram tokens --nav', () => {
    const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/--nav(-[\w-]+)?:/);
  });
});

describe('ajuste da cor de destaque', () => {
  it('verde #005C46 é clareado no tema escuro até passar de 4,5:1', () => {
    const c = ajustarContraste('#005c46', '#131a18');
    expect(c).not.toBe('#005c46');
    expect(contraste(c, '#131a18')).toBeGreaterThanOrEqual(4.5);
  });
  it('verde #005C46 já passa no tema claro', () => {
    expect(ajustarContraste('#005c46', '#ffffff')).toBe('#005c46');
  });
  it('cor clara escolhida pelo usuário é escurecida no tema claro', () => {
    expect(contraste(ajustarContraste('#ffe066', '#f4f6f5'), '#f4f6f5')).toBeGreaterThanOrEqual(4.5);
  });
});
