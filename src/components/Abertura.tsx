import { useLayoutEffect, useRef, useState } from 'react';
import type { Preco, Radar } from '../schema/radar';
import { dataCurta, diaMes, variacao } from '../lib/formato';
import { partesAbertura, fraseDoDia } from '../lib/abertura';
import { SeloAntigo, SeloOrigem, Variacao } from './Basicos';
import { useAbrirHistorico } from './HistoricoAtivo';

/**
 * Abertura da tela Hoje: data da edição, nome do indicador, o número grande (72 px), a variação do dia
 * e a frase do dia (o h1). O número abre o histórico do ativo.
 */
export function Abertura({ radar, item }: { radar: Radar; item: Preco | null }) {
  return (
    <section className="abertura" aria-label="Abertura">
      <p className="abertura-edicao" title={radar.edicao.titulo ?? undefined}>
        Edição de <span className="num">{dataCurta(radar.edicao.data)}</span>
      </p>
      {item && <NumeroAbertura item={item} edicaoData={radar.edicao.data} />}
      <h1 className="abertura-frase">{fraseDoDia(radar)}</h1>
    </section>
  );
}

function NumeroAbertura({ item, edicaoData }: { item: Preco; edicaoData: string }) {
  const abrir = useAbrirHistorico();
  const p = partesAbertura(item.valor!, item.unidade);
  const caixa = useRef<HTMLButtonElement>(null);
  const linha = useRef<HTMLSpanElement>(null);
  // Se número e unidade não cabem lado a lado, a unidade desce para a linha da variação (o número nunca encolhe).
  const [unidadeAbaixo, setUnidadeAbaixo] = useState(false);
  useLayoutEffect(() => {
    const b = caixa.current;
    const l = linha.current;
    if (!b || !l || !p.sufixo) return;
    const medir = () => {
      const unidade = l.querySelector<HTMLElement>('.abertura-unidade-medida');
      const num = l.querySelector<HTMLElement>('.abertura-valor');
      if (!unidade || !num) return;
      setUnidadeAbaixo(num.offsetWidth + 8 + unidade.offsetWidth > b.clientWidth);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(b);
    return () => ro.disconnect();
  }, [p.sufixo, p.numero]);

  return (
    <button
      ref={caixa}
      type="button"
      className="abertura-numero"
      onClick={() => abrir(item.id)}
      aria-label={`${item.nome}: ${p.completo}. Ver histórico`}
    >
      <span className="abertura-rotulo">{item.nome}</span>
      <span ref={linha} className="abertura-linha num" aria-hidden="true">
        {p.prefixo && <span className="abertura-prefixo">{p.prefixo}</span>}
        <span className="abertura-valor">{p.numero}</span>
        {/* Medida sempre presente (invisível quando a unidade desce), para decidir se cabe. */}
        {p.sufixo && (
          <span className={`abertura-unidade abertura-unidade-medida${unidadeAbaixo ? ' invisivel' : ''}`}>{p.sufixo}</span>
        )}
      </span>
      <span className="abertura-var" aria-hidden="true">
        {unidadeAbaixo && p.sufixo && <span className="abertura-unidade-abaixo">{p.sufixo} · </span>}
        {variacao(item) && (
          <>
            <Variacao item={item} />
            <span className={`var var-${variacao(item)!.dir}`}> {item.periodo ? 'na semana' : 'no dia'}</span>
            <span className="mudo"> · </span>
          </>
        )}
        <span className="mudo">{item.periodo ? `semana ${item.periodo}` : `ref. ${diaMes(item.data_ref)}`}</span>
      </span>
      <span className="abertura-selos">
        <SeloOrigem item={item} />
        <SeloAntigo item={item} edicaoData={edicaoData} />
      </span>
    </button>
  );
}
