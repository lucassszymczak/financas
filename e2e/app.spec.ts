import { expect, test, type Page } from '@playwright/test';

const ABAS = [
  'hoje',
  'mercado',
  'mercado/setores',
  'mercado/acoes',
  'renda-fixa',
  'renda-fixa/di',
  'agro',
  'agro/guarapuava',
  'clima',
  'agenda',
  'calculadoras',
  'historico',
  'config',
];

async function semRolagemHorizontal(page: Page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
}

async function carregarExemplo(page: Page) {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Radar de Investimentos' })).toBeVisible();
  await page.getByRole('button', { name: /Ver exemplo/ }).click();
  await expect(page.getByText('Datafolha: empate técnico')).toBeVisible();
}

test('boas-vindas, exemplo e tela Hoje', async ({ page }) => {
  await carregarExemplo(page);
  // Abertura: edição, IBOVESPA, o número em 72 px (sem casas acima de 10.000), a variação e a frase do dia como h1.
  const abertura = page.locator('.abertura');
  await expect(abertura.locator('.abertura-edicao')).toHaveText('Edição de 16/10/2026');
  await expect(abertura.locator('.abertura-rotulo')).toHaveText('Ibovespa');
  await expect(abertura.locator('.abertura-valor')).toHaveText('204.324');
  await expect(abertura.getByRole('button', { name: /Ibovespa: 204\.324,26 pts/ })).toBeVisible();
  await expect(abertura.locator('.abertura-var')).toContainText('1,06% no dia');
  await expect(abertura.locator('.abertura-var')).toContainText('ref. 15/10');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cautela aqui, alívio lá fora');
  expect(await abertura.locator('.abertura-valor').evaluate((e) => getComputedStyle(e).fontSize)).toBe('72px');
  // Na Hoje não há migalha: a Abertura faz o papel do cabeçalho. O Ibovespa não se repete nos cartões.
  await expect(page.locator('.migalha')).toHaveCount(0);
  await expect(page.locator('.kpi', { hasText: 'Ibovespa' })).toHaveCount(0);
  // O termômetro inteiro abre as Leituras do dia.
  await expect(page.locator('.painel-leituras').getByRole('heading', { name: 'Termômetro', exact: true })).toBeVisible();
  // Identidade Oracle Capital: assinatura no topo, títulos em Source Serif 4, texto em Source Sans 3.
  await expect(page.getByRole('link', { name: 'Oracle Capital · Radar de Investimentos: ir para Hoje' })).toBeVisible();
  const estilo = await page.evaluate(() => ({
    titulo: getComputedStyle(document.querySelector('.abertura-frase')!).fontFamily,
    numero: getComputedStyle(document.querySelector('.abertura-valor')!).fontFamily,
    texto: getComputedStyle(document.body).fontFamily,
    faixa: getComputedStyle(document.querySelector('.topo')!).backgroundColor,
    cantos: getComputedStyle(document.querySelector('.kpi')!).borderRadius,
  }));
  expect(estilo.titulo).toContain('Source Serif 4');
  expect(estilo.texto).toContain('Source Sans 3');
  expect(estilo.numero).toContain('Source Sans 3');
  // Vidro: canto de 4 px (a exceção do manual para telas); as barras de ponta a ponta seguem retas.
  expect(estilo.cantos).toBe('4px');
  // Ordem: Abertura, indicadores, alertas, Leituras do dia (com o termômetro), notícias.
  const painel = page.locator('.painel-leituras');
  await expect(painel.getByRole('heading', { name: 'Leituras do dia' })).toBeVisible();
  await expect(painel.getByRole('link', { name: /No campo/ })).toHaveAttribute('href', '#/clima');
  await expect(painel.getByRole('link', { name: /Guarapuava/ })).toBeVisible();
  const ordem = await page.evaluate(() =>
    ['.abertura', '.kpis', '.alertas', '.painel-leituras', '.lista-cards'].map(
      (s) => document.querySelector(s)!.getBoundingClientRect().top,
    ),
  );
  expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
  // Logo e título da página aparecem inteiros (sem reticências), também no celular.
  const cortados = await page.evaluate(
    () =>
      [...document.querySelectorAll('.logo, .abertura-frase, .abertura-edicao, .abertura-valor')].filter(
        (e) => e.scrollWidth > e.clientWidth,
      ).length,
  );
  expect(cortados).toBe(0);
  // As outras telas mantêm a migalha com o título.
  await page.goto('./#/mercado');
  await expect(page.locator('.migalha h1')).toBeVisible();
  await page.goto('./#/hoje');
  // Fita: começa pelos principais (Ibovespa) e tem o seletor com setores e categorias.
  await expect(page.locator('.fita-item').first()).toContainText('IBOV');
  await expect(page.getByLabel('O que mostrar na fita')).toHaveValue('principais');
  await expect(page.getByLabel('Indicadores principais').getByText('Dólar comercial')).toBeVisible();
  await expect(page.getByText('3 cotações com dado antigo')).toBeVisible();
  await expect(page.getByText('Guarapuava (PR): frio (17/10 a 20/10)')).toBeVisible();

  // Notícia abre em pop-up com fundo desfocado
  await page.getByRole('button', { name: /Datafolha: empate técnico/ }).click();
  const popup = page.getByRole('dialog');
  await expect(popup).toBeVisible();
  await expect(popup.getByRole('heading', { name: 'Por que aconteceu' })).toBeVisible();
  await expect(popup.getByRole('link', { name: 'InfoMoney' })).toBeVisible();
  const desfoque = await page.locator('.modal-fundo').evaluate((e) => getComputedStyle(e).backdropFilter);
  expect(desfoque).toContain('blur');
  await semRolagemHorizontal(page);
  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);
  await page.getByRole('button', { name: /Datafolha: empate técnico/ }).click();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('todas as abas abrem sem rolagem horizontal', async ({ page }) => {
  await carregarExemplo(page);
  for (const aba of ABAS) {
    await page.goto(`./#/${aba}`);
    await expect(page.locator('main')).not.toBeEmpty();
    await semRolagemHorizontal(page);
  }
});

test('várias edições: limites, sparkline, histórico e modo leitura', async ({ page }) => {
  await carregarExemplo(page);
  await page
    .getByTestId('input-arquivo')
    .first()
    .setInputFiles(['e2e/fixtures/radar_2026-10-19.json', 'e2e/fixtures/radar_2026-10-20.json']);
  await expect(page.getByText('2 edições carregadas.')).toBeVisible();
  // O arquivo de 20/10 tem dólar acima de 5,10 e DI jan/29 acima de 12,75.
  await expect(page.getByText('Dólar comercial acima de 5,10')).toBeVisible();
  await expect(page.locator('.kpi-limite')).toHaveCount(2);

  await page.goto('./#/historico');
  await expect(page.getByText('Edições salvas (3)')).toBeVisible();
  await expect(page.locator('.grafico canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Abrir' }).last().click();
  await expect(page.getByText('modo leitura')).toBeVisible();
  await page.getByRole('button', { name: 'Voltar para a mais recente' }).click();
  await expect(page.getByText('modo leitura')).toHaveCount(0);
});

test('arquivo inválido mostra o campo com problema', async ({ page }) => {
  await carregarExemplo(page);
  await page.getByTestId('input-arquivo').first().setInputFiles('e2e/fixtures/radar_invalido.json');
  await expect(page.getByRole('dialog')).toContainText('edicao.data: campo obrigatório ausente');
  await expect(page.getByRole('dialog')).toContainText('cotacoes[2].valor: esperado número, veio texto');
});

test('edição repetida pergunta antes de substituir', async ({ page }) => {
  await carregarExemplo(page);
  await page.getByTestId('input-arquivo').first().setInputFiles('docs/radar_2026-10-16.json');
  await expect(page.getByRole('dialog')).toContainText('Já existe uma edição de 16/10/2026');
  await page.getByRole('button', { name: 'Manter a atual' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('mercado: lista limpa, preço, grupos recolhíveis e mapa de calor', async ({ page }) => {
  await carregarExemplo(page);
  await page.goto('./#/mercado');
  await expect(page.getByText(/ações sem preço no arquivo de hoje/)).toBeVisible();
  // Grupo com dado vem aberto; o resumo mostra quedas e ausentes.
  const blue = page.getByRole('button', { name: /Blue chips/ });
  await expect(blue).toHaveAttribute('aria-expanded', 'true');
  await expect(blue).toContainText('▼ 4');
  await expect(page.locator('#grupo-w-Blue-chips').getByRole('button', { name: 'Petrobras PN: ver detalhes' })).toContainText(
    'sem preço',
  );
  await blue.click();
  await expect(blue).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#grupo-w-Blue-chips').getByRole('button', { name: 'Petrobras PN: ver detalhes' })).toHaveCount(0);
  // Itens ausentes ficam numa linha só.
  await expect(page.getByText('+ 4 sem dado hoje')).toBeVisible();
  await semRolagemHorizontal(page);

  // Mapa de calor
  await page.getByRole('button', { name: '▦ Mapa' }).click();
  await expect(page.locator('.bloco.mapa-b2').first()).toBeVisible();
  await semRolagemHorizontal(page);

  // Com preço no arquivo
  await page.getByTestId('input-arquivo').first().setInputFiles('e2e/fixtures/radar_2026-10-20.json');
  await expect(page.getByText('Edição de 20/10/2026 (manhã) carregada.')).toBeVisible();
  await page.goto('./#/mercado');
  await page.getByRole('button', { name: '☰ Lista' }).click();
  await page.getByRole('button', { name: /Blue chips/ }).click();
  await expect(page.locator('#grupo-w-Blue-chips').getByRole('button', { name: 'Petrobras PN: ver detalhes' })).toContainText(
    '30,12',
  );
});

test('detalhe do ativo pelo ticker: gráfico, estatísticas e notícias', async ({ page }) => {
  await carregarExemplo(page);
  await page
    .getByTestId('input-arquivo')
    .first()
    .setInputFiles(['e2e/fixtures/radar_2026-10-19.json', 'e2e/fixtures/radar_2026-10-20.json']);
  await expect(page.getByText('2 edições carregadas.')).toBeVisible();
  // A fita está sempre rolando: o foco do teclado segura o item; Enter para a fita nele e abre o detalhe.
  await page.locator('.fita-item').first().focus();
  await page.keyboard.press('Enter');
  const det = page.getByRole('dialog');
  await expect(page.locator('.fita-selo')).toHaveText('Parada em IBOV');
  await expect(page.locator('.fita-item.sel').first()).toContainText('IBOV');
  await expect(det.getByRole('heading', { name: 'Ibovespa' })).toBeVisible();
  await expect(det.locator('.grafico canvas')).toBeVisible();
  await expect(det.getByText('Mínimo · máximo')).toBeVisible();
  await expect(det.getByText('Edições com dado')).toBeVisible();
  await expect(det.getByText('No Radar de hoje')).toBeVisible();
  await expect(det.getByText('Datafolha: empate técnico')).toBeVisible();
  await det.getByRole('button', { name: '7d' }).click();
  await expect(det.locator('.grafico canvas')).toBeVisible();
  await semRolagemHorizontal(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('.fita-item.sel')).toHaveCount(0);
});

test('busca no universo amplo de cotações e mostra os dados do pregão', async ({ page }) => {
  await carregarExemplo(page);
  await page.getByTestId('input-arquivo').first().setInputFiles('e2e/fixtures/radar_2026-10-20.json');
  await expect(page.getByText('Edição de 20/10/2026 (manhã) carregada.')).toBeVisible();
  await page.goto('./#/mercado');
  await page.getByLabel('Buscar ativo', { exact: true }).fill('wege');
  await expect(page.getByRole('button', { name: /Resultados \(1\)/ })).toBeVisible();
  await page.getByRole('button', { name: 'WEG ON: ver detalhes' }).click();
  const det = page.getByRole('dialog');
  await expect(det.getByText('Volume financeiro')).toBeVisible();
  await expect(det.getByText('R$ 612,0 mi')).toBeVisible();
  await expect(det.getByText('Faixa de 52 semanas')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByLabel('Buscar ativo', { exact: true }).fill('');
  // A watchlist passa a mostrar ativos que vieram só no bloco amplo.
  await expect(page.getByRole('button', { name: 'Small Caps: ver detalhes' })).toBeVisible();
  // A fita "Principais" continua só com o Radar curado; "Todas as ações" traz o bloco amplo.
  await expect(page.locator('.fita-item', { hasText: 'WEGE3' })).toHaveCount(0);
  await page.getByLabel('O que mostrar na fita').selectOption('acoes');
  await expect(page.locator('.fita-item', { hasText: 'WEGE3' }).first()).toBeAttached();
  await semRolagemHorizontal(page);
});

test('calculadora CDB x LCA', async ({ page }) => {
  await carregarExemplo(page);
  await page.goto('./#/calculadoras');
  // CDI vem null no exemplo: campo vazio com aviso.
  await expect(page.getByText('CDI não veio nos arquivos carregados')).toBeVisible();
  await page.getByLabel('CDI anual').fill('15');
  await expect(page.getByText(/equivale a um CDB de 107,7% do CDI/)).toBeVisible();
});

test('conversões puxam a cotação do dia, trocam com o produto e aceitam outro valor', async ({ page }) => {
  await carregarExemplo(page);
  await page.goto('./#/calculadoras');
  await page.getByRole('button', { name: 'Juros e conversões' }).click();
  const dolar = page.getByLabel('Dólar', { exact: true });
  await expect(dolar).toHaveValue('5,087');
  await expect(page.getByLabel('Soja Chicago', { exact: true })).toHaveValue('12,63');
  await expect(page.getByLabel('Soja saca 60 kg', { exact: true })).toHaveValue('154,70');
  await expect(page.getByLabel('Arroba do boi (15 kg)', { exact: true })).toHaveValue('380,20');
  await expect(page.getByText(/Cotação: Dólar comercial/)).toBeVisible();
  // Trocar o produto troca as cotações.
  await page.getByLabel('Produto', { exact: true }).selectOption('milho');
  await expect(page.getByLabel('Milho Chicago', { exact: true })).toHaveValue('4,8075');
  await expect(page.getByLabel('Milho saca 60 kg', { exact: true })).toHaveValue('65,43');
  await expect(page.getByText(/US\$ 4,8075\/bushel de milho/)).toBeVisible();
  // Trigo sem Chicago no arquivo: campo vazio com aviso, saca da praça regional.
  await page.getByLabel('Produto', { exact: true }).selectOption('trigo');
  await expect(page.getByLabel('Trigo Chicago', { exact: true })).toHaveValue('');
  await expect(page.getByText('Trigo em Chicago não veio nos arquivos: digite o valor.')).toBeVisible();
  await expect(page.getByLabel('Trigo saca 60 kg', { exact: true })).toHaveValue('79,00');
  // Dá para digitar outro valor e voltar à cotação.
  await dolar.fill('5,50');
  await expect(page.getByText(/R\$ 380,20\/@ = US\$ 69,13\/@/)).toBeVisible();
  await page.getByRole('button', { name: 'Usar cotação (5,087)' }).click();
  await expect(dolar).toHaveValue('5,087');
  await expect(page.getByRole('button', { name: /Usar cotação/ })).toHaveCount(0);
  await semRolagemHorizontal(page);
});

test('backup: exportar e restaurar', async ({ page }) => {
  await carregarExemplo(page);
  await page.goto('./#/config');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Exportar backup/ }).click();
  const arquivo = await (await download).path();

  await page.getByRole('button', { name: 'Apagar todas as edições' }).click();
  await page.getByRole('button', { name: 'Apagar tudo' }).click();
  await expect(page.getByText('0 edições salvas')).toBeVisible();

  await page.getByTestId('input-backup').setInputFiles(arquivo);
  await page.getByRole('button', { name: 'Restaurar', exact: true }).click();
  await expect(page.getByText('1 edição salva')).toBeVisible();
});

test('alterna o tema', async ({ page }) => {
  await carregarExemplo(page);
  const antes = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole('button', { name: /Mudar para tema/ }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).not.toBe(antes);
});

test('funciona sem internet depois de aberto (service worker)', async ({ page, context }) => {
  await carregarExemplo(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByText('Datafolha: empate técnico')).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Datafolha: empate técnico')).toBeVisible();
  // As duas texturas (Papel no claro, Guilhochê no escuro) vêm do cache e carregam sem internet.
  for (const [tema, arquivo] of [
    ['light', 'papel'],
    ['dark', 'guilhoche'],
  ]) {
    await page.emulateMedia({ colorScheme: tema as 'light' | 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', tema);
    const carregou = await page.evaluate(async (nome) => {
      const fundo = getComputedStyle(document.body, '::before').backgroundImage;
      const url = [...fundo.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]!).find((u) => u.includes(nome));
      if (!url) return 'sem url';
      const img = new Image();
      img.src = url;
      return img.decode().then(
        () => 'ok',
        () => 'falhou',
      );
    }, arquivo);
    expect(carregou, tema).toBe('ok');
  }
  await context.setOffline(false);
});

test('menu superior, busca do topo, setores e fita', async ({ page }, info) => {
  const celular = info.project.name === 'celular';
  await carregarExemplo(page);
  await page.getByTestId('input-arquivo').first().setInputFiles('e2e/fixtures/radar_2026-10-20.json');
  await expect(page.getByText('Edição de 20/10/2026 (manhã) carregada.')).toBeVisible();

  // Menu: no celular o ☰ abre a lista em tela cheia; no computador o submenu abre ao passar o mouse.
  if (celular) await page.getByRole('button', { name: 'Abrir menu' }).click();
  const mercado = page.getByRole('button', { name: 'Mercado', exact: true });
  if (celular) await mercado.click();
  else await mercado.hover();
  const sub = page.locator('#submenu-mercado');
  await expect(sub.getByRole('link', { name: /Índices globais/ })).toContainText('6');
  await sub.getByRole('link', { name: /^Ações/ }).click();
  await expect(page).toHaveURL(/#\/mercado\/acoes$/);
  await expect(page.locator('.migalha h1')).toHaveText('Ações');
  if (!celular) await expect(mercado).toHaveClass(/ativo/);
  // Chips de setor filtram a tabela de ações.
  await page.getByRole('button', { name: 'Bens industriais' }).click();
  await expect(page.locator('.tabela-ativos tbody tr')).toHaveCount(2);
  await page.getByRole('button', { name: 'Todos', exact: true }).click();
  await semRolagemHorizontal(page);

  // Setores: cartões com média e a tabela do setor, ordenável.
  if (celular) await page.getByRole('button', { name: 'Abrir menu' }).click();
  const setores = page.getByRole('button', { name: 'Setores', exact: true });
  if (celular) await setores.click();
  else await setores.hover();
  await expect(page.locator('#submenu-setores').getByRole('link', { name: /Financeiro/ })).toContainText('−1,22%');
  await page
    .locator('#submenu-setores')
    .getByRole('link', { name: /Financeiro/ })
    .click();
  await expect(page.locator('.migalha h1')).toHaveText('Financeiro');
  await expect(page.locator('.setor', { hasText: 'Financeiro' })).toContainText('3 ações');
  await expect(page.locator('.setor', { hasText: 'Financeiro' })).toContainText('▼ 3');
  const linhas = page.locator('.tabela-ativos tbody tr');
  await expect(linhas).toHaveCount(3);
  await page.getByRole('button', { name: /Variação/ }).click();
  await expect(linhas.first()).toContainText('BBDC4');
  await page.getByRole('button', { name: /Variação/ }).click();
  await expect(linhas.first()).toContainText('BBAS3');
  await semRolagemHorizontal(page);

  // Busca do topo: ativos (inclusive do bloco amplo) e setores.
  // A busca é um botão que abre o campo na largura toda do topo.
  await page.getByRole('button', { name: 'Buscar ativo ou notícia' }).click();
  const busca = page.getByLabel('Buscar ativo, setor ou notícia');
  await expect(busca).toBeFocused();
  await busca.fill('financ');
  await expect(page.getByRole('listbox').getByRole('option', { name: /SETOR.*Financeiro/ })).toBeVisible();
  await busca.fill('wege');
  await page.getByRole('listbox').getByRole('option', { name: /WEGE3/ }).click();
  await expect(page.getByRole('dialog').getByText('Volume financeiro')).toBeVisible();
  await page.keyboard.press('Escape');

  // Fita: clique sem arrastar para nela e abre o detalhe; fechar faz voltar a rodar.
  await page.getByLabel('O que mostrar na fita').selectOption('setor:Financeiro');
  await expect(page.locator('.fita-item').first()).toContainText('ITUB4');
  await page.evaluate(() => window.scrollTo(0, 0));
  const caixa = (await page.locator('.fita-item').first().boundingBox())!;
  // No celular, toque; no computador, clique.
  if (celular) await page.touchscreen.tap(caixa.x + 8, caixa.y + caixa.height / 2);
  else await page.mouse.click(caixa.x + 8, caixa.y + caixa.height / 2);
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.fita-selo')).toHaveText(/^Parada em /);
  await expect(page.locator('.fita-item.sel').first()).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(page.locator('.fita-item.sel')).toHaveCount(0);
});

test('celular: a faixa das taxas não estica em telas curtas (Renda fixa)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await carregarExemplo(page);
  const altura = async (rota: string) => {
    await page.goto(rota);
    await expect(page.locator('.taxas-faixa')).toBeVisible();
    return (await page.locator('.taxas-faixa').boundingBox())!.height;
  };
  const hoje = await altura('./#/hoje');
  const rendaFixa = await altura('./#/renda-fixa');
  expect(rendaFixa).toBe(hoje);
  expect(hoje).toBeLessThan(100);
});

test('Hoje no celular: número, variação, frase e 2 indicadores sem rolar; o número abre o histórico', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await carregarExemplo(page);
  const visivel = async (sel: string) => {
    const b = (await page.locator(sel).first().boundingBox())!;
    const nav = (await page.locator('nav.inferior').boundingBox())!;
    return b.y >= 0 && b.y + b.height <= nav.y;
  };
  for (const sel of ['.abertura-valor', '.abertura-var', '.abertura-frase', '.kpi >> nth=0', '.kpi >> nth=1'])
    expect(await visivel(sel), sel).toBe(true);
  // Um único elemento de 72 px na tela.
  const grandes = await page.evaluate(
    () =>
      [...document.querySelectorAll('body *')].filter(
        (e) => getComputedStyle(e).fontSize === '72px' && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3),
      ).length,
  );
  expect(grandes).toBe(1);
  await page.locator('.abertura-numero').click();
  await expect(page.getByRole('dialog')).toContainText('Ibovespa');
});

test('Hoje em 320 px: o número cabe sem encolher; sem espaço, a unidade desce para a linha da variação', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await carregarExemplo(page);
  expect(await page.locator('.abertura-valor').evaluate((e) => getComputedStyle(e).fontSize)).toBe('72px');
  // Em 320 px "204.324 pontos" ainda cabe na mesma linha.
  await expect(page.locator('.abertura-linha .abertura-unidade')).toBeVisible();
  await semRolagemHorizontal(page);
  // Mais estreito do que isso, a unidade desce para a linha da variação e o número continua em 72 px.
  await page.addStyleTag({ content: '.abertura-numero { max-width: 250px; }' });
  await expect(page.locator('.abertura-var')).toContainText('pontos ·');
  await expect(page.locator('.abertura-linha .abertura-unidade')).toBeHidden();
  expect(await page.locator('.abertura-valor').evaluate((e) => getComputedStyle(e).fontSize)).toBe('72px');
  await semRolagemHorizontal(page);
});

test('Configurações: o número que abre a tela Hoje pode ser outro indicador', async ({ page }) => {
  await carregarExemplo(page);
  await page.goto('./#/config');
  const campo = page.getByLabel('Número que abre a tela Hoje');
  await expect(campo).toHaveValue('IBOV');
  await campo.selectOption('USDBRL');
  await page.goto('./#/hoje');
  await expect(page.locator('.abertura-rotulo')).toHaveText('Dólar comercial');
  await expect(page.locator('.abertura-valor')).toHaveText('5,087');
  // O Ibovespa volta para os cartões; o dólar sai deles.
  await expect(page.locator('.kpi', { hasText: 'Ibovespa' })).toHaveCount(1);
  await expect(page.locator('.kpi', { hasText: 'Dólar comercial' })).toHaveCount(0);
});

test('fundo: Papel no claro e Guilhochê no escuro, parado ao rolar; tema fixado não pisca ao abrir', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await carregarExemplo(page);
  const fundo = () =>
    page.evaluate(() => {
      const cs = getComputedStyle(document.body, '::before');
      return { imagem: cs.backgroundImage, posicao: cs.position, corpo: getComputedStyle(document.body).backgroundColor };
    });
  let f = await fundo();
  expect(f.imagem).toContain('papel');
  expect(f.posicao).toBe('fixed');
  expect(f.corpo).toBe('rgba(0, 0, 0, 0)');
  // Fixa o escuro em Configurações.
  await page.goto('./#/config');
  await page.getByLabel('Tema', { exact: true }).selectOption('escuro');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  f = await fundo();
  expect(f.imagem).toContain('guilhoche');
  // Ao reabrir com o aparelho no claro, o primeiro tema aplicado (pelo script do index.html, antes do React)
  // já é o escuro, com a barra do navegador na cor do escuro.
  await page.addInitScript(() => {
    const w = window as unknown as { primeiro?: { tema: string; barra: string | null } };
    new MutationObserver((_, o) => {
      const tema = document.documentElement.dataset.theme;
      if (tema && !w.primeiro) {
        w.primeiro = { tema, barra: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null };
        o.disconnect();
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-theme'] });
  });
  await page.reload();
  const primeiro = await page.evaluate(() => (window as unknown as { primeiro?: unknown }).primeiro);
  expect(primeiro).toEqual({ tema: 'dark', barra: '#0e1830' });
});

test('vidro: fita no lugar certo, topo do celular ganha vidro ao rolar, menu ☰ inteiro e nada de vidro dentro de vidro', async ({
  page,
}, info) => {
  const celular = info.project.name === 'celular';
  await carregarExemplo(page);
  // Um bloco só de taxas e fita, com 48 px; na Hoje do celular ele vem depois dos indicadores.
  await expect(page.locator('.taxas-faixa')).toHaveCount(1);
  expect((await page.locator('.taxas-faixa').boundingBox())!.height).toBe(48);
  const y = async (sel: string) => (await page.locator(sel).first().boundingBox())!.y;
  if (celular) expect(await y('.taxas-faixa')).toBeGreaterThan(await y('.kpi'));
  else expect(await y('.taxas-faixa')).toBeLessThan(await y('.abertura'));
  await page.goto('./#/mercado');
  expect(await y('.taxas-faixa')).toBeLessThan(await y('.migalha'));
  await page.goto('./#/hoje');

  // Nenhum elemento com desfoque dentro de outro com desfoque (o topo usa o ::before).
  const aninhados = await page.evaluate(() => {
    const vidro = (e: Element, p?: string) => !['none', ''].includes(getComputedStyle(e, p).backdropFilter);
    const todos = [...document.querySelectorAll('*')].filter((e) => vidro(e) || vidro(e, '::before'));
    return todos.filter((e) => todos.some((o) => o !== e && o.contains(e))).length;
  });
  expect(aninhados).toBe(0);
  expect(await page.locator('.topo').evaluate((e) => getComputedStyle(e).backdropFilter)).toBe('none');

  if (!celular) return;
  // Sem rolar, a barra é transparente; ao rolar, ganha o vidro 2.
  const opacidade = () => page.locator('.topo').evaluate((e) => getComputedStyle(e, '::before').opacity);
  await expect.poll(opacidade).toBe('0');
  await page.mouse.wheel(0, 400);
  await expect(page.locator('.topo')).toHaveClass(/rolou/);
  await expect.poll(opacidade).toBe('1');
  // O menu ☰ abre em tela cheia, até o pé da tela.
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const menu = (await page.locator('#menu-principal').boundingBox())!;
  const tela = page.viewportSize()!;
  expect(menu.y + menu.height).toBeGreaterThanOrEqual(tela.height - 1);
  expect(menu.width).toBe(tela.width);
});

test('pop-ups em vidro 3 sobre o véu; campos com borda de 3:1 e foco visível', async ({ page }) => {
  await carregarExemplo(page);
  await page.getByRole('button', { name: /Datafolha: empate técnico/ }).click();
  const popup = page.getByRole('dialog');
  await expect(popup).toBeVisible();
  const estilo = await page.evaluate(() => {
    const fundo = getComputedStyle(document.querySelector('.modal-fundo')!);
    const modal = document.querySelector('.modal')!;
    const cs = getComputedStyle(modal);
    return {
      veu: fundo.backgroundColor,
      desfoque: fundo.backdropFilter,
      vidroProprio: cs.backdropFilter,
      canto: cs.borderRadius,
      titulo: getComputedStyle(modal.querySelector('h2')!).fontSize,
    };
  });
  expect(estilo.veu).toBe('rgba(11, 20, 38, 0.48)');
  expect(estilo.desfoque).toBe('blur(8px)');
  expect(estilo.vidroProprio).toBe('none');
  expect(estilo.canto).toBe('4px');
  expect(estilo.titulo).toBe('28px');
  const secao = popup.getByRole('heading', { name: 'Por que aconteceu' });
  await expect(secao).toHaveCSS('font-size', '16px');
  await expect(secao).toHaveCSS('font-weight', '600');
  await page.keyboard.press('Escape');

  // Campos: fundo opaco, borda --borda-campo e contorno de 2 px no foco pelo teclado.
  await page.goto('./#/config');
  const campo = page.getByLabel('Nome do app');
  const borda = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--borda-campo').trim());
  await expect(campo).toHaveCSS('border-top-color', borda === '#737b8c' ? 'rgb(115, 123, 140)' : 'rgb(125, 139, 171)');
  // Foco pelo teclado: Tab a partir do elemento anterior até chegar ao campo.
  await campo.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(campo).toBeFocused();
  await expect(campo).toHaveCSS('outline-width', '2px');
});

test('sem vidro quando o sistema pede: transparência reduzida, contraste maior, cores forçadas, impressão e movimento reduzido', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'a emulação de prefers-reduced-transparency usa o protocolo do Chromium');
  await carregarExemplo(page);
  const estado = () =>
    page.evaluate(() => {
      const kpi = getComputedStyle(document.querySelector('.kpi')!);
      return {
        desfoque: kpi.backdropFilter,
        fundo: kpi.backgroundColor,
        textura:
          getComputedStyle(document.body, '::before').display === 'none'
            ? 'nenhuma'
            : getComputedStyle(document.body, '::before').backgroundImage,
        transicao: getComputedStyle(document.querySelector('.topo')!, '::before').transitionDuration,
      };
    });
  const normal = await estado();
  expect(normal.desfoque).toContain('blur(16px)');
  expect(normal.fundo).toMatch(/rgba\(.*, 0\.62\)/);
  expect(normal.transicao).toBe('0.15s');

  const cdp = await page.context().newCDPSession(page);
  const sistema = (features: { name: string; value: string }[], media = '') =>
    cdp.send('Emulation.setEmulatedMedia', { media, features });

  // Transparência reduzida: vidro vira o equivalente opaco, sem desfoque; a textura continua.
  await sistema([{ name: 'prefers-reduced-transparency', value: 'reduce' }]);
  let s = await estado();
  expect(s.desfoque).toBe('none');
  expect(s.fundo).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  expect(s.textura).not.toBe('nenhuma');

  // Contraste maior: opaco e sem textura.
  await sistema([{ name: 'prefers-contrast', value: 'more' }]);
  s = await estado();
  expect(s.desfoque).toBe('none');
  expect(s.fundo).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  expect(s.textura).toBe('none');

  // Cores forçadas: sem fundo e sem vidro.
  await sistema([{ name: 'forced-colors', value: 'active' }]);
  s = await estado();
  expect(s.desfoque).toBe('none');
  expect(s.textura).toBe('nenhuma');

  // Impressão: sem fundo e sem vidro.
  await sistema([], 'print');
  s = await estado();
  expect(s.desfoque).toBe('none');
  expect(s.textura).toBe('nenhuma');

  // Movimento reduzido: o topo troca de estado sem transição.
  await sistema([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  expect((await estado()).transicao).toBe('0s');
});
