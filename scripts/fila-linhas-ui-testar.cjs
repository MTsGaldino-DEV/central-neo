// Interface real, Supabase simulado: nenhuma leitura ou gravação remota.
// Confere as linhas por serviço (selo 1/2, Duplicar, Excluir só a linha), a coluna Supervisor no lugar da Localidade
// e a repetição de NSMC entre duas linhas do mesmo serviço.
// Requer o Vite aberto e o Playwright local usado pelos demais testes de UI.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('../.tmp-faturamento/browser/node_modules/playwright');

const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const api = new URL(env.VITE_NEO_SUPABASE_URL);
const urlBase = process.env.NEO_TEST_URL || 'http://127.0.0.1:5173';
const id = '00000000-0000-0000-0000-000000000001';
const user = { id, email: 'teste@example.invalid', aud: 'authenticated', role: 'authenticated' };
const session = { access_token: 'teste-local', refresh_token: 'teste-local', expires_at: Math.floor(Date.now() / 1000) + 86400,
  expires_in: 86400, token_type: 'bearer', user };

// 910000001 (NSIS): linha 1 com códigos e linha 2 em branco.   910000002 (NSIS): uma linha só, com códigos.
// 910000003 (NSRI): duas linhas com a mesma NSMC 8001 (repetida).
const base = (servico, tipo_serv, parte, posicao, qtd_partes, extra) => ({
  servico, tipo_serv, parte, posicao, qtd_partes, etapa: 'AGUARDANDO_SALESFORCE', fluxo_novo: true, sem_cobranca: false, origem: 'MANUAL',
  observacao: 'Serviço fictício', termino: '2026-11-18T15:00:00Z', localidade: '2002', zona: null, supervisor: 'Ana', supervisor_equipe: 'Ana',
  qtd_itens: 1, valor_inicial_total: 10, valor_final_total: 10, itens_sem_nsmp: 0, itens_sem_nspr: 0, itens_sem_fatura: 1, itens_divergentes: 0,
  itens_sem_valor_pago: 0, valor_us_reais: null, valor_inicial_reais_total: 0, valor_final_reais_total: 0,
  nsmps: '5001', nsprs: '5001', equipes: '4404', data_lancamento_sf: null, faturas: null, ...extra,
});
const vazia = { etapa: 'A_FECHAR', qtd_itens: 0, nsmps: null, nsprs: null, equipes: null, supervisor: null, supervisor_equipe: null, valor_inicial_total: 0, valor_final_total: 0 };
const original = () => [
  base('910000001', 'NSIS', 1, 1, 2, { nsmps: '5001', nsprs: '5001' }),
  base('910000001', 'NSIS', 2, 2, 2, vazia),
  base('910000002', 'NSIS', 1, 1, 1, { nsmps: '5002', nsprs: '5002', supervisor: 'Bia' }),
  base('910000003', 'NSRI', 1, 1, 2, { nsmps: '8001', nsprs: '8001' }),
  base('910000003', 'NSRI', 2, 2, 2, { nsmps: '8001', nsprs: '8001', supervisor: 'Caio' }),
];
const itens = [
  ['910000001', 1, '5001'], ['910000002', 1, '5002'], ['910000003', 1, '8001'], ['910000003', 2, '8001'],
].map(([servico, parte, nsmp], i) => ({
  id: `00000000-0000-0000-0000-0000000002${String(i).padStart(2, '0')}`, servico, parte, descricao: 'Poda', codigo: null, quantidade: 1, fator: 1,
  fator_unitario: null, equipe: '4404', valor_inicial: 10, us_adicional: null, nsmp, nspr: nsmp, valor_final: 10, fatura: null,
  observacao: null, criado_em: '2026-11-20T12:00:00Z', atualizado_em: '2026-11-20T12:00:00Z',
}));
const tipos = { 910000001: 'NSIS', 910000002: 'NSIS', 910000003: 'NSRI' };
const lerIn = (v) => v.replace(/^in\.\(|\)$/g, '').split(',').map((s) => s.replace(/^"|"$/g, ''));

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const falhas = [];
  let page;
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)),
      { key: 'sb-' + api.hostname.split('.')[0] + '-auth-token', value: session });
    let linhas = original();
    const chamadas = [];
    const pedidosDeLinha = [];
    await context.route('**/*.supabase.co/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const recurso = url.pathname.split('/').pop();
      const objeto = (req.headers().accept || '').includes('vnd.pgrst.object');
      const q = (c) => url.searchParams.get(c);
      let corpo = [];
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 200 });
      if (url.hostname !== api.hostname) corpo = objeto ? null : [];
      else if (recurso === 'user') corpo = user;
      else if (recurso === 'neo_acessos') corpo = { user_id: id, papel: 'USUARIO', ativo: true, modulos: ['fechamento'] };
      else if (recurso === 'colaboradores') corpo = { id, nome: 'Teste local' };
      else if (recurso === 'neo_duplicar_linha') {
        const { p_servico } = req.postDataJSON();
        chamadas.push(['duplicar', p_servico]);
        const ultimas = linhas.filter((n) => n.servico === p_servico);
        const nova = Math.max(...ultimas.map((n) => n.parte)) + 1;
        linhas = linhas.map((n) => (n.servico === p_servico ? { ...n, qtd_partes: n.qtd_partes + 1 } : n));
        linhas.push(base(p_servico, tipos[p_servico], nova, ultimas.length + 1, ultimas.length + 1, vazia));
        corpo = nova;
      } else if (recurso === 'neo_excluir_nsis') {
        const { p_servico, p_parte } = req.postDataJSON();
        chamadas.push(['excluir', p_servico, p_parte]);
        linhas = linhas.filter((n) => !(n.servico === p_servico && (p_parte === undefined || n.parte === p_parte)));
        // como o banco: as linhas que sobram se reordenam
        const restam = linhas.filter((n) => n.servico === p_servico);
        linhas = linhas.map((n) => (n.servico === p_servico ? { ...n, qtd_partes: restam.length, posicao: restam.indexOf(n) + 1 } : n));
        corpo = null;
      } else if (recurso === 'neo_vw_nsis') {
        corpo = linhas.filter((n) => ['tipo_serv', 'etapa', 'servico', 'parte'].every((c) => !q(c) || q(c) === 'eq.' + n[c]));
        if (q('parte')) pedidosDeLinha.push(q('parte'));
        if (objeto) corpo = corpo[0];
      } else if (recurso === 'neo_nsis_itens') {
        corpo = itens.filter((it) => ['servico', 'parte', 'nsmp', 'nspr'].every((c) => {
          const f = q(c);
          if (!f) return true;
          if (f.startsWith('eq.')) return String(it[c]) === f.slice(3);
          if (f.startsWith('in.')) return lerIn(f).includes(it[c]);
          return false;
        }));
        if ((q('select') || '').includes('neo_nsis!inner')) {
          corpo = corpo.map((it) => ({ servico: it.servico, parte: it.parte, nsmp: it.nsmp, nspr: it.nspr, neo_nsis: { tipo_serv: tipos[it.servico] } }));
        }
      } else if (recurso !== 'neo_vw_contrato_itens') {
        falhas.push('Requisição inesperada: ' + recurso);
      }
      const total = Array.isArray(corpo) ? corpo.length : 1;
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': total ? `0-${total - 1}/${total}` : '*/0' }, body: JSON.stringify(corpo) });
    });
    page = await context.newPage();
    page.on('pageerror', (e) => falhas.push(e.message));
    page.setDefaultTimeout(7000);
    page.setDefaultNavigationTimeout(60000);
    let aceitar = false;
    const dialogos = [];
    page.on('dialog', async (d) => { dialogos.push(d.message()); await (aceitar ? d.accept() : d.dismiss()); });
    const linhaDe = (s, n = 0) => page.getByRole('row').filter({ hasText: s }).nth(n);

    // Colunas: Supervisor no lugar da Localidade
    await page.goto(`${urlBase}/fechamento?tipo=NSIS&etapa=TODAS`);
    await linhaDe('910000001').waitFor();
    const cabecalhos = (await page.locator('thead th').allInnerTexts()).map((t) => t.trim().toLowerCase());
    assert.ok(cabecalhos.includes('supervisor'), 'coluna Supervisor: ' + cabecalhos.join('|'));
    assert.ok(!cabecalhos.includes('localidade'), 'sem coluna Localidade');
    assert.match(await linhaDe('910000001', 0).innerText(), /Ana/);
    assert.match(await linhaDe('910000002').innerText(), /Bia/);

    // Selo da linha dentro do serviço
    assert.equal(await page.getByRole('row').filter({ hasText: '910000001' }).count(), 2, 'duas linhas do mesmo serviço');
    assert.match(await linhaDe('910000001', 0).innerText(), /1\/2/);
    assert.match(await linhaDe('910000001', 1).innerText(), /2\/2/);
    assert.ok(!/\d\/\d/.test((await linhaDe('910000002').innerText()).replace(/\d{2}\/\d{2}\/\d{4}/g, '')), 'serviço de uma linha não tem selo');
    await page.screenshot({ path: path.resolve('.tmp-faturamento/fila-linhas-nsis.png') });

    // Duplicar só aparece em linha com códigos (a linha em branco não)
    assert.equal(await linhaDe('910000001', 0).getByRole('button', { name: /Duplicar a linha/ }).count(), 1);
    assert.equal(await linhaDe('910000001', 1).getByRole('button', { name: /Duplicar a linha/ }).count(), 0, 'linha em branco não duplica');

    // Duplicar abre a linha nova para preencher
    await linhaDe('910000002').getByRole('button', { name: 'Duplicar a linha da NSIS 910000002' }).click();
    const janela = page.getByRole('dialog');
    await janela.getByText('NSIS · linha 2 de 2').waitFor();
    assert.deepEqual(chamadas.at(-1), ['duplicar', '910000002']);
    assert.ok(pedidosDeLinha.includes('eq.2'), 'a janela pede a linha 2 do serviço');
    assert.equal(new URL(page.url()).searchParams.get('linha'), '2');
    await janela.locator('#equipe-fluxo').waitFor();
    assert.equal(await janela.getByRole('button', { name: /Marcar|Não há nada a cobrar/ }).count(), 0, 'sem "sem cobrança" em serviço de várias linhas');
    await page.screenshot({ path: path.resolve('.tmp-faturamento/fila-linhas-duplicada.png') });
    await janela.getByRole('button', { name: 'Fechar', exact: true }).first().click();

    // Excluir uma linha de serviço com várias: pergunta pela linha e manda p_parte
    await page.goto(`${urlBase}/fechamento?tipo=NSIS&etapa=TODAS`);
    aceitar = false;
    await linhaDe('910000001', 1).getByRole('button', { name: 'Excluir a linha 2 da NSIS 910000001' }).click();
    assert.match(dialogos.at(-1), /Excluir a linha 2 de 2 da NSIS 910000001/);
    assert.equal(chamadas.filter((c) => c[0] === 'excluir').length, 0, 'cancelar não exclui');
    aceitar = true;
    await linhaDe('910000001', 1).getByRole('button', { name: /Excluir a linha 2/ }).click();
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 0);
    await page.waitForTimeout(600);
    assert.deepEqual(chamadas.at(-1), ['excluir', '910000001', 2]);
    // sobrou uma linha só no 910000001: excluir apaga o serviço todo (sem p_parte)
    await linhaDe('910000001').getByRole('button', { name: 'Excluir a NSIS 910000001' }).click();
    await page.waitForTimeout(600);
    assert.deepEqual(chamadas.at(-1), ['excluir', '910000001', undefined]);

    // NSMC igual em duas linhas do mesmo serviço: as duas ficam amarelas
    await page.goto(`${urlBase}/fechamento?tipo=NSRI&etapa=TODAS`);
    await page.locator('tr.duplicada').first().waitFor();
    assert.equal(await page.locator('tr.duplicada').count(), 2, 'as duas linhas da NSRI');
    assert.match(await linhaDe('910000003', 0).getAttribute('title'), /NSMC 8001 também no serviço 910000003 \(outra linha\)/);
    await page.screenshot({ path: path.resolve('.tmp-faturamento/fila-linhas-nsri.png') });

    assert.deepEqual(falhas, []);
    console.log('OK: Supervisor no lugar da Localidade, selo 1/2, Duplicar (só com códigos) abrindo a linha nova, excluir só a linha, NSMC repetida entre linhas do mesmo serviço. Nenhum dado remoto alterado.');
  } catch (e) {
    await page?.screenshot({ path: path.resolve('.tmp-faturamento/fila-linhas-falha.png') });
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
