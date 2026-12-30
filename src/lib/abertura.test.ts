import { describe, expect, it } from 'vitest';
import exemplo from '../schema/exemplo.json';
import { radarSchema, type Radar } from '../schema/radar';
import { escolherAbertura, fraseDoDia, partesAbertura } from './abertura';

const base = (): Radar => radarSchema.parse(structuredClone(exemplo));

describe('Abertura da tela Hoje', () => {
  it('usa o indicador escolhido; sem valor, o primeiro KPI com valor; sem nenhum, nada', () => {
    const r = base();
    expect(escolherAbertura(r, 'IBOV')?.id).toBe('IBOV');
    expect(escolherAbertura(r, 'USDBRL')?.id).toBe('USDBRL');
    r.cotacoes.find((c) => c.id === 'IBOV')!.valor = null;
    const primeiro = [...r.cotacoes, ...r.agro].find((c) => c.kpi && c.valor !== null)!;
    expect(escolherAbertura(r, 'IBOV')?.id).toBe(primeiro.id);
    expect(escolherAbertura(r, 'NAO_EXISTE')?.id).toBe(primeiro.id);
    for (const c of [...r.cotacoes, ...r.agro]) c.valor = null;
    expect(escolherAbertura(r, 'IBOV')).toBeNull();
  });
  it('acima de 10.000 sem casas decimais; abaixo como nos cartões; valor completo à parte', () => {
    expect(partesAbertura(204324.26, 'pts')).toEqual({
      prefixo: '',
      numero: '204.324',
      sufixo: 'pontos',
      completo: '204.324,26 pts',
    });
    expect(partesAbertura(5.087, 'R$')).toMatchObject({ prefixo: 'R$', numero: '5,087', sufixo: '' });
    expect(partesAbertura(12.73, '% a.a.')).toMatchObject({ numero: '12,73%', sufixo: 'a.a.' });
  });
  it('frase: primeira frase do termômetro até 60 caracteres; senão o tom; sem termômetro, a data', () => {
    const r = base();
    expect(fraseDoDia(r)).toBe('Cautela aqui, alívio lá fora');
    r.termometro = {
      tom: 'cautela',
      texto: 'Uma primeira frase bem mais comprida do que sessenta caracteres, sem dúvida nenhuma. Outra.',
    };
    expect(fraseDoDia(r)).toBe('Termômetro: cautela');
    r.termometro = null;
    expect(fraseDoDia(r)).toBe('Radar de 16/10');
  });
});

describe('numeroAbertura na configuração', () => {
  it('config antiga, backup ou sincronização sem o campo abre com o Ibovespa', async () => {
    const { normalizarConfig } = await import('./config');
    expect(normalizarConfig({ nomeApp: 'X', tema: 'claro' }).numeroAbertura).toBe('IBOV');
    expect(normalizarConfig({ numeroAbertura: '' }).numeroAbertura).toBe('IBOV');
    expect(normalizarConfig({ numeroAbertura: 42 }).numeroAbertura).toBe('IBOV');
    expect(normalizarConfig({ numeroAbertura: 'USDBRL' }).numeroAbertura).toBe('USDBRL');
  });
});
