// Interface real da Disponibilidade com o Supabase simulado em memória (nenhuma escrita remota).
// Dados: .tmp-faturamento/disp-dados.json, gerado da planilha por .tmp-faturamento/gerar-disp-historico.py.
// Rode com `npm run dev` aberto (ou NEO_TEST_URL). Capturas em .tmp-faturamento/disp-*.png.
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { chromium } = require('../.tmp-faturamento/browser/node_modules/playwright');

const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const api = new URL(env.VITE_NEO_SUPABASE_URL);
const urlBase = (process.env.NEO_TEST_URL || 'http://localhost:5173').replace(/\/$/, '');
const saida = path.resolve('.tmp-faturamento');
const dados = JSON.parse(fs.readFileSync(path.join(saida, 'disp-dados.json'), 'utf8'));
const id = '00000000-0000-0000-0000-000000000001';
const usuario = { id, email: 'teste@example.invalid', aud: 'authenticated', role: 'authenticated' };
const sessao = { access_token: 'teste-local', refresh_token: 'teste-local', expires_at: Math.floor(Date.now() / 1000) + 86400, expires_in: 86400, token_type: 'bearer', user: usuario };
const MULT = ['Veículo Quebrado', 'Atraso superior a 4h', 'Descadastramento Antecipado'];
const texto = async (l) => (await l.textContent()).replace(/\s+/g, ' ').trim();

function banco() {
  const linhas = new Map();
  const k = (d, f) => `${d}|${f}`;
  for (const o of dados.ocorrencias) linhas.set(k(o.dia, o.frota), { dia: o.dia, frota: o.frota, situacao: 'OCORRENCIA', causa: o.causa, observacao: null });
  for (let d = new Date(2026, 2, 23); d <= new Date(2026, 9, 31); d.setDate(d.getDate() + 1)) {
    const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    for (const f of dados.frotas) if (!linhas.has(k(dia, f.frota))) linhas.set(k(dia, f.frota), { dia, frota: f.frota, situacao: 'CADASTROU', causa: null, observacao: null });
  }
  return { linhas, k, estados: [], feriados: [], config: { valor_ocorrencia: 864, meta_mensal: 30000 }, escritas: [], falhar: false, fimSemanaAte: '2026-03-22' };
}

async function novoContexto(browser, db, largura, altura, papel, modulos) {
  const context = await browser.newContext({ viewport: { width: largura, height: altura } });
  await context.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: 'sb-' + api.hostname.split('.')[0] + '-auth-token', value: sessao });
  await context.route('**/*.supabase.co/**', async (route) => {
    const req = route.request(); const url = new URL(req.url()); const recurso = url.pathname.split('/').pop(); const metodo = req.method();
    if (metodo === 'OPTIONS') return route.fulfill({ status: 200 });
    let corpo = null, status = 200;
    if (url.hostname === api.hostname) {
      if (recurso === 'user') corpo = usuario;
      else if (recurso === 'neo_acessos') corpo = { user_id: id, papel, modulos, ativo: true };
      else if (recurso === 'colaboradores') corpo = { id, nome: 'Revisao da interface' };
      else if (recurso === 'neo_disp_frotas') corpo = dados.frotas.map((f) => ({ ...f, ativo: true }));
      else if (recurso === 'neo_disp_mes') {
        const { p_ano, p_mes } = req.postDataJSON();
        const pre = `${p_ano}-${String(p_mes).padStart(2, '0')}`;
        corpo = [...db.linhas.values()].filter((l) => l.dia.startsWith(pre)).map((l) => ({ origem: 'TELA', ...l }));
      } else if (recurso === 'neo_disp_ano') {
        corpo = [...db.linhas.values()].filter((l) => l.situacao === 'OCORRENCIA' && l.origem !== 'AUTO').map(({ dia, frota, causa }) => ({ dia, frota, causa }));
      } else if (recurso === 'neo_disp_config') {
        if (metodo === 'PATCH') { assert.equal(papel, 'ADMIN', 'só o admin altera a meta'); Object.assign(db.config, req.postDataJSON()); db.escritas.push({ meta: db.config.meta_mensal }); corpo = [{ id: 1 }]; }
        else corpo = db.config;
      } else if (recurso === 'neo_disp_preencher_fim_de_semana') {
        // Imita a RPC 060: preenche sábado/domingo sem linha (equipe ativa) depois de fimSemanaAte, até o "hoje" do teste, e avança a data.
        const hojeTeste = '2026-11-06';
        const off = (f, d) => { let r = false; for (const e of db.estados.filter((x) => x.frota === f).sort((a, b) => a.dia.localeCompare(b.dia))) { if (e.dia > d) break; r = !e.ativa; } return r; };
        let criadas = 0;
        if (db.fimSemanaAte < hojeTeste) {
          for (let d = new Date(2026, 2, 23); ; d.setDate(d.getDate() + 1)) {
            const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            if (dia > hojeTeste) break;
            if (dia <= db.fimSemanaAte || ![0, 6].includes(d.getDay()) || db.feriados.includes(dia)) continue;
            for (const f of dados.frotas) if (!db.linhas.has(db.k(dia, f.frota)) && !off(f.frota, dia)) {
              db.linhas.set(db.k(dia, f.frota), { dia, frota: f.frota, situacao: 'OCORRENCIA', causa: 'Folga de fim de escala', observacao: null, origem: 'AUTO' }); criadas++;
            }
          }
          db.fimSemanaAte = hojeTeste;
        }
        db.preenchimentos = (db.preenchimentos ?? 0) + 1;
        corpo = criadas;
      } else if (recurso === 'neo_disp_equipe_estado') {
        corpo = [...db.estados].sort((a, b) => a.frota - b.frota || a.dia.localeCompare(b.dia));
      } else if (recurso === 'neo_disp_equipe_alterar') {
        // Imita a RPC 058: grava a mudança e, ao desativar, apaga as marcações dos dias que ficaram desativados.
        const { p_frota, p_dia, p_ativa } = req.postDataJSON();
        db.escritas.push({ rpc: recurso, p_frota, p_dia, p_ativa });
        if (db.falhar) { status = 500; corpo = { message: 'falha simulada', code: 'XX000' }; }
        else {
          db.estados = db.estados.filter((e) => !(e.frota === p_frota && e.dia === p_dia)).concat({ frota: p_frota, dia: p_dia, ativa: p_ativa });
          const off = (f, d) => { let r = false; for (const e of db.estados.filter((x) => x.frota === f).sort((a, b) => a.dia.localeCompare(b.dia))) { if (e.dia > d) break; r = !e.ativa; } return r; };
          let apagadas = 0;
          if (!p_ativa) for (const [chave, l] of [...db.linhas]) if (l.frota === p_frota && l.dia >= p_dia && off(l.frota, l.dia)) { db.linhas.delete(chave); apagadas++; }
          corpo = apagadas;
        }
      } else if (recurso === 'neo_disp_feriados') {
        corpo = [...db.feriados].sort().map((dia) => ({ dia }));
      } else if (recurso === 'neo_disp_feriado_alterar') {
        // Imita a RPC 063: marca ou desmarca o feriado do dia; ao marcar, apaga as marcações do dia de todas as frotas.
        const { p_dia, p_feriado } = req.postDataJSON();
        db.escritas.push({ rpc: recurso, p_dia, p_feriado });
        if (db.falhar) { status = 500; corpo = { message: 'falha simulada', code: 'XX000' }; }
        else {
          let apagadas = 0;
          if (p_feriado) {
            db.feriados = [...new Set([...db.feriados, p_dia])];
            for (const [chave, l] of [...db.linhas]) if (l.dia === p_dia) { db.linhas.delete(chave); apagadas++; }
          } else db.feriados = db.feriados.filter((d) => d !== p_dia);
          corpo = apagadas;
        }
      } else if (recurso === 'neo_disp_lancamentos') {
        db.escritas.push({ metodo, corpo: req.postData(), consulta: url.search });
        if (db.falhar) { status = 500; corpo = { message: 'falha simulada', code: 'XX000' }; }
        else if (metodo === 'POST') { for (const l of req.postDataJSON()) db.linhas.set(db.k(l.dia, l.frota), l); corpo = []; }
        else if (metodo === 'DELETE') { db.linhas.delete(db.k(url.searchParams.get('dia').replace('eq.', ''), Number(url.searchParams.get('frota').replace('eq.', '')))); corpo = []; }
      } else throw Error('Requisição inesperada: ' + recurso);
    }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2026-11-06T12:00:00'));
  return { context, page };
}

const celula = (page, f, d) => page.locator(`.disp-cel[data-frota="${f}"][data-dia="${d}"]`);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const falhas = [];
  try {
    for (const [nome, w, h] of [['desk', 1440, 900], ['larga', 1920, 1080], ['cel', 390, 844]]) {
      const db = banco();
      const { context, page } = await novoContexto(browser, db, w, h, 'ADMIN', []);
      page.on('pageerror', (e) => falhas.push(`${nome}: ${e.message}`));
      const semRolagem = async (onde) => {
        const [a, b] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
        assert.ok(a <= b, `${nome}/${onde}: rolagem lateral ${a} > ${b}`);
      };

      // Ao entrar na aba, a visão principal é o mês atual
      await page.goto(urlBase + '/disponibilidade');
      await page.getByRole('heading', { name: 'Conferência do mês' }).waitFor();
      assert.equal(await texto(page.getByTestId('mes-atual')), 'Novembro de 2026');
      assert.equal(await page.getByRole('radio', { name: 'Mês inteiro' }).getAttribute('aria-checked'), 'true');
      assert.equal(await celula(page, 4052, '2026-11-07').isDisabled(), true, 'dia futuro não abre');
      assert.equal(await celula(page, 4052, '2026-11-03').getAttribute('class').then((c) => c.includes(' p')), true, 'novembro começa em falta conferir');

      // Sábado e domingo já vêm como folga de fim de escala (13/11/2026); dia útil segue em falta conferir
      const domingo = celula(page, 4052, '2026-11-01');
      assert.equal(await domingo.textContent(), 'FF', 'domingo vem como folga de fim de escala');
      assert.equal(await domingo.getAttribute('class').then((c) => c.includes(' c')), true, 'contestável, não multa');
      assert.match(await domingo.getAttribute('aria-label'), /automático/);
      assert.equal(await page.locator('.disp-cel.p[data-dia="2026-11-01"]').count(), 0, 'fim de semana não fica em falta conferir');
      assert.match(await texto(page.locator('section').first()), /Dias conferidos1 de 6/, 'só o domingo (1/11) está conferido; 2 a 6/11 ainda faltam');
      assert.match(await texto(page.locator('section').first()), /Contestáveis0/, 'a folga automática não entra em Contestáveis');
      // Alteração manual vence o automático e perde a marca de automático
      await domingo.click();
      await page.getByRole('button', { name: 'Cadastrou', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('.disp-cel[data-frota="4052"][data-dia="2026-11-01"]').classList.contains('ok'));
      assert.equal(await domingo.textContent(), '', 'marcado à mão como cadastrou');
      // Limpar marcação deixa em falta conferir e o dia NÃO é preenchido de novo, nem ao trocar de mês e voltar
      await domingo.click();
      await page.getByText('Limpar marcação').click();
      await page.waitForFunction(() => document.querySelector('.disp-cel[data-frota="4052"][data-dia="2026-11-01"]').classList.contains('p'));
      assert.match(await domingo.getAttribute('aria-label'), /falta conferir/, 'limpar deixa em falta conferir');
      await page.getByRole('button', { name: 'Mês anterior' }).click();
      await page.getByTestId('mes-atual').getByText('Outubro de 2026').waitFor();
      await page.getByRole('button', { name: 'Próximo mês' }).click();
      await page.getByTestId('mes-atual').getByText('Novembro de 2026').waitFor();
      await celula(page, 4052, '2026-11-01').waitFor();
      assert.match(await celula(page, 4052, '2026-11-01').getAttribute('aria-label'), /falta conferir/, 'não volta sozinho');
      assert.ok(db.preenchimentos >= 3, 'a tela pede o preenchimento a cada leitura de mês');
      assert.equal([...db.linhas.values()].filter((l) => l.origem === 'AUTO' && l.frota === 4052 && l.dia === '2026-11-01').length, 0);

      // Outubro bate com a planilha e com a foto
      await page.getByRole('button', { name: 'Mês anterior' }).click();
      await page.getByTestId('mes-atual').getByText('Outubro de 2026').waitFor();
      await page.locator('.disp-grade tbody tr:not(.disp-grupo)').first().waitFor();
      const resumo = await texto(page.locator('section').first());
      assert.match(resumo, /Dias conferidos31 de 31/);
      assert.match(resumo, /-R\$ 7\.776/);
      assert.match(resumo, /Frotas com multa8/);
      assert.match(resumo, /Contestáveis56/);
      assert.equal(await page.locator('.disp-grade thead th').count(), 33, '31 dias, frota e valor');
      assert.equal(await page.locator('.disp-grade tbody tr:not(.disp-grupo)').count(), 62);
      assert.equal(await page.locator('.disp-cel.m[data-frota="9477"]').count(), 2);
      assert.equal(await celula(page, 9477, '2026-10-30').textContent(), 'VQ');
      // Cadastrou: verde com check, em tom diferente do contestável (outubro: 1.922 células, 65 ocorrências)
      assert.equal(await page.locator('.disp-cel.ok').count(), 1857);
      assert.equal(await page.locator('.disp-cel[aria-label$="cadastrou"]:not(.ok)').count(), 0);
      const pintura = (sel) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return { fundo: c.backgroundColor, imagem: c.backgroundImage }; });
      const ok = await pintura('.disp-cel.ok'), cont = await pintura('.disp-cel.c');
      assert.match(ok.imagem, /^url\("data:image\/svg/, 'o check aparece');
      assert.equal(cont.imagem, 'none', 'contestável fica sem check');
      assert.equal(cont.fundo, 'rgb(255, 235, 156)', 'contestável em amarelo de alerta');
      assert.equal(await page.locator('.disp-cel.ok').first().textContent(), '');
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(saida, `disp-mes-${nome}.png`) });
      await semRolagem('mês');

      // Histórico da frota
      await page.locator('[data-frota-hist="9477"]').click();
      const hist = page.getByRole('dialog');
      await hist.getByText('O que aconteceu', { exact: true }).waitFor();
      const th = await texto(hist);
      assert.match(th, /Multas no mês-R\$ 1\.728/);
      assert.match(th, /Ocorrências3/);
      assert.match(th, /Descadastramento Antecipado/);
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(saida, `disp-historico-${nome}.png`) });
      await page.keyboard.press('Escape');
      await hist.waitFor({ state: 'detached' });

      // Filtro
      await page.getByRole('button', { name: 'Só com multa' }).click();
      assert.equal(await page.locator('.disp-grade tbody tr:not(.disp-grupo)').count(), 8);
      await page.getByRole('button', { name: 'Elton' }).click();
      assert.ok(await page.locator('.disp-grade tbody tr:not(.disp-grupo)').count() < 8);
      await page.getByRole('button', { name: 'Todas', exact: true }).click();
      await page.getByRole('button', { name: 'Todas as frotas' }).click();

      // Marcar pela grade (novembro)
      await page.getByRole('button', { name: 'Próximo mês' }).click();
      await page.getByTestId('mes-atual').getByText('Novembro de 2026').waitFor();
      await celula(page, 4052, '2026-11-03').click();
      const pop = page.locator('[data-slot="popover-content"]');
      await pop.getByLabel('Observação').fill('oficina');
      await page.waitForTimeout(100);
      await page.screenshot({ path: path.join(saida, `disp-celula-${nome}.png`) });
      await pop.getByRole('button', { name: 'Veículo Quebrado' }).click();
      await pop.waitFor({ state: 'detached' });
      assert.match(await celula(page, 4052, '2026-11-03').getAttribute('class'), /\bm\b/);
      assert.deepEqual(db.linhas.get('2026-11-03|4052'), { dia: '2026-11-03', frota: 4052, situacao: 'OCORRENCIA', causa: 'Veículo Quebrado', observacao: 'oficina' });
      assert.match(await texto(page.locator('section').first()), /-R\$ 864/);

      // Falha ao salvar: volta como estava e avisa
      db.falhar = true;
      await celula(page, 4174, '2026-11-03').click();
      await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Atestado' }).click();
      await page.getByRole('alert').waitFor();
      assert.match(await celula(page, 4174, '2026-11-03').getAttribute('class'), /\bp\b/, 'a marcação recusada volta atrás');
      assert.equal(db.linhas.has('2026-11-03|4174'), false);
      db.falhar = false;

      // Limpar
      await celula(page, 4052, '2026-11-03').click();
      const pop2 = page.locator('[data-slot="popover-content"]');
      assert.equal(await pop2.getByLabel('Observação').inputValue(), 'oficina');
      await pop2.getByRole('button', { name: 'Limpar marcação' }).click();
      await pop2.waitFor({ state: 'detached' });
      assert.equal(db.linhas.has('2026-11-03|4052'), false);
      assert.match(await celula(page, 4052, '2026-11-03').getAttribute('class'), /\bp\b/);

      // Marcar Cadastrou pela célula: fica verde com check na hora
      await celula(page, 4052, '2026-11-03').click();
      const pop3 = page.locator('[data-slot="popover-content"]');
      await pop3.getByRole('button', { name: 'Cadastrou' }).click();
      await pop3.waitFor({ state: 'detached' });
      assert.match(await celula(page, 4052, '2026-11-03').getAttribute('class'), /\bok\b/);
      assert.equal(db.linhas.get('2026-11-03|4052').situacao, 'CADASTROU');

      // Desativar equipe (Matheus, 11/11/2026): clicar no dia da equipe, "Desativar equipe"; vale daí em diante até reativar.
      {
        const classe = async (f, d) => (await celula(page, f, d).getAttribute('class')).split(/\s+/);
        await celula(page, 4052, '2026-11-03').click();
        const popD = page.locator('[data-slot="popover-content"]');
        await popD.getByRole('button', { name: 'Desativar equipe' }).waitFor();
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(saida, `disp-desativar-opcao-${nome}.png`) });
        // Havia marcação a partir do dia: pede confirmação e apaga.
        let aviso = '';
        page.once('dialog', (dlg) => { aviso = dlg.message(); void dlg.accept(); });
        await popD.getByRole('button', { name: 'Desativar equipe' }).click();
        await popD.waitFor({ state: 'detached' });
        assert.match(aviso, /serão apagadas/, 'avisa que apaga as marcações');
        assert.equal(db.linhas.has('2026-11-03|4052'), false, 'marcação do dia some');
        assert.deepEqual(db.estados, [{ frota: 4052, dia: '2026-11-03', ativa: false }]);
        for (const d of ['2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06']) assert.ok((await classe(4052, d)).includes('d'), `desativada em ${d}`);
        const futuro = celula(page, 4052, '2026-11-07');
        assert.ok(!(await classe(4052, '2026-11-07')).includes('d'), 'dia fora do período não ganha ícone');
        assert.equal(await futuro.isDisabled(), true, 'e continua sem abrir');
        assert.match(await futuro.getAttribute('aria-label'), /fora do período/);
        assert.equal((await pintura('.disp-cel:disabled')).imagem.startsWith('url('), false, 'listrado, sem ícone');
        assert.ok(!(await classe(4052, '2026-11-02')).includes('d'), 'antes do dia fica como estava');
        assert.equal((await pintura('.disp-cel.d')).imagem.startsWith('url("data:image/svg'), true, 'ícone próprio');
        assert.equal(await celula(page, 4052, '2026-11-04').textContent(), '');
        await page.mouse.move(0, 0);
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(saida, `disp-desativada-${nome}.png`) });

        // Dia desativado oferece só reativar
        await celula(page, 4052, '2026-11-05').click();
        const popR = page.locator('[data-slot="popover-content"]');
        await popR.getByRole('button', { name: 'Reativar a equipe' }).waitFor();
        assert.match(await texto(popR), /desativada desde 03\/11\/2026/);
        assert.equal(await popR.getByRole('button', { name: 'Cadastrou', exact: true }).count(), 0);
        assert.equal(await popR.getByRole('button', { name: 'Desativar equipe' }).count(), 0);
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(saida, `disp-reativar-opcao-${nome}.png`) });
        await page.keyboard.press('Escape');
        await popR.waitFor({ state: 'detached' });

        // Na lista do dia, a equipe aparece desativada e não conta como falta conferir
        await page.locator('[data-ir-dia="2026-11-05"]').click();
        await page.getByRole('heading', { name: 'Conferência do dia' }).waitFor();
        const linhaD = page.locator('[data-frota="4052"]');
        assert.equal(await linhaD.getAttribute('data-desativada'), 'sim');
        assert.match(await texto(linhaD), /Desativada desde 03\/11/);
        assert.equal(await linhaD.getByRole('button', { name: 'Cadastrou', exact: true }).count(), 0);
        assert.match(await texto(page.locator('section').first()), /Conferidas0 de 611 equipe desativada/);
        await page.getByRole('button', { name: /Marcar 61 que faltam/ }).waitFor();
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(saida, `disp-dia-desativada-${nome}.png`) });
        await semRolagem('dia desativada');
        // Reativar pela lista a partir do dia 05: dias 03 e 04 seguem desativados
        await linhaD.getByRole('button', { name: 'Reativar equipe' }).click();
        await linhaD.getByRole('button', { name: 'Cadastrou', exact: true }).waitFor();
        assert.deepEqual(db.estados, [{ frota: 4052, dia: '2026-11-03', ativa: false }, { frota: 4052, dia: '2026-11-05', ativa: true }]);
        assert.match(await texto(page.locator('section').first()), /Conferidas0 de 62/);
        await page.getByRole('radio', { name: 'Mês inteiro' }).click();
        await page.getByRole('heading', { name: 'Conferência do mês' }).waitFor();
        assert.ok((await classe(4052, '2026-11-04')).includes('d'));
        assert.ok(!(await classe(4052, '2026-11-05')).includes('d'), 'reativar deixa o dia sem dados');
        assert.ok((await classe(4052, '2026-11-05')).includes('p'));

        // Reativar pelo dia 03 volta tudo ao normal
        await celula(page, 4052, '2026-11-03').click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Reativar a equipe' }).click();
        assert.ok(!(await classe(4052, '2026-11-03')).includes('d'));
        assert.ok((await classe(4052, '2026-11-03')).includes('p'));

        // Falha no banco: volta como estava e avisa
        db.falhar = true;
        await celula(page, 4822, '2026-11-04').click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Desativar equipe' }).click();
        await page.getByRole('alert').waitFor();
        assert.ok(!(await classe(4822, '2026-11-04')).includes('d'), 'desativação recusada volta atrás');
        db.falhar = false;
      }

      // Feriado (Matheus, 15/12/2026): marcar em uma frota vale para a coluna inteira, por cima de qualquer marcação; não desconta nada.
      {
        const dF = '2026-11-02';
        const classe = async (f, d) => (await celula(page, f, d).getAttribute('class')).split(/\s+/);
        // Duas frotas já marcadas nesse dia: uma cadastrou, a outra com multa.
        await celula(page, 4174, dF).click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Cadastrou', exact: true }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
        await celula(page, 4822, dF).click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Veículo Quebrado' }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
        assert.equal(db.linhas.size > 0 && db.linhas.has(`${dF}|4174`) && db.linhas.has(`${dF}|4822`), true);

        // A célula oferece "Feriado"; com marcações no dia, pede confirmação e avisa quantas apaga
        await celula(page, 4052, dF).click();
        const popF = page.locator('[data-slot="popover-content"]');
        await popF.getByRole('button', { name: 'Feriado', exact: true }).waitFor();
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(saida, `disp-feriado-opcao-${nome}.png`) });
        let avisoF = '';
        page.once('dialog', (dlg) => { avisoF = dlg.message(); void dlg.dismiss(); });
        await popF.getByRole('button', { name: 'Feriado', exact: true }).click();
        assert.match(avisoF, /todas as frotas/);
        assert.match(avisoF, /2 marcações/);
        assert.deepEqual(db.feriados, [], 'cancelar não grava');
        assert.equal(db.linhas.has(`${dF}|4174`), true, 'cancelar não apaga');
        await popF.waitFor({ state: 'visible' });
        page.once('dialog', (dlg) => { void dlg.accept(); });
        await popF.getByRole('button', { name: 'Feriado', exact: true }).click();
        await popF.waitFor({ state: 'detached' });

        // A coluna inteira vira feriado, também a de quem já tinha marcação; nada fica gravado nesse dia
        assert.deepEqual(db.feriados, [dF]);
        assert.equal([...db.linhas.values()].filter((l) => l.dia === dF).length, 0, 'o banco apagou as marcações do dia');
        assert.equal(await page.locator(`.disp-cel.f[data-dia="${dF}"]`).count(), 62, 'as 62 frotas ficam em feriado');
        assert.equal(await page.locator(`.disp-cel[data-dia="${dF}"]:not(.f)`).count(), 0);
        assert.match(await celula(page, 4174, dF).getAttribute('aria-label'), /feriado · R\$ 0/);
        assert.equal(await celula(page, 4822, dF).textContent(), '', 'sem sigla de multa');
        assert.match(await page.locator(`th:has([data-ir-dia="${dF}"])`).getAttribute('class'), /disp-feriado/, 'a coluna ganha destaque no cabeçalho');
        const pf = await pintura('.disp-cel.f');
        assert.equal(pf.imagem.startsWith('url("data:image/svg'), true, 'ícone próprio');
        assert.equal(pf.fundo, 'rgb(227, 233, 236)', 'cinza, como a equipe desativada');
        assert.match(await texto(page.locator('section').first()), /Dias conferidos1 de 6/, 'o feriado conta como dia conferido');
        assert.match(await texto(page.locator('section').first()), /Frotas com multa0/);
        await page.mouse.move(0, 0);
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(saida, `disp-feriado-${nome}.png`) });
        await semRolagem('feriado mês');

        // Em dia de feriado o popover oferece remover o feriado e também marcar a equipe que trabalhou
        await celula(page, 4174, dF).click();
        const popFR = page.locator('[data-slot="popover-content"]');
        await popFR.getByRole('button', { name: 'Remover o feriado' }).waitFor();
        assert.equal(await popFR.getByRole('button', { name: 'Feriado', exact: true }).count(), 0, 'já é feriado: não oferece marcar de novo');
        await popFR.getByRole('button', { name: 'Cadastrou', exact: true }).waitFor();
        await popFR.getByRole('button', { name: 'Veículo Quebrado' }).waitFor();
        assert.match(await texto(popFR), /Se esta equipe trabalhou/);
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(saida, `disp-feriado-remover-${nome}.png`) });

        // Equipe que trabalha em feriado: marcada por cima, aparece com a marcação; as outras seguem em feriado
        await popFR.getByRole('button', { name: 'Cadastrou', exact: true }).click();
        await popFR.waitFor({ state: 'detached' });
        await celula(page, 4822, dF).click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Veículo Quebrado' }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
        assert.equal(db.linhas.get(`${dF}|4174`)?.situacao, 'CADASTROU', 'gravou por cima do feriado');
        assert.equal(db.linhas.get(`${dF}|4822`)?.causa, 'Veículo Quebrado');
        assert.ok((await classe(4174, dF)).includes('ok'), 'cadastrou no feriado');
        assert.ok((await classe(4822, dF)).includes('m'), 'não cadastrou (quebrada) no feriado');
        assert.equal(await celula(page, 4822, dF).textContent(), 'VQ');
        assert.match(await celula(page, 4174, dF).getAttribute('aria-label'), /trabalhou no feriado/);
        assert.equal(await page.locator(`.disp-cel.f[data-dia="${dF}"]`).count(), 60, 'as outras 60 seguem em feriado');
        assert.match(await texto(page.locator('section').first()), /Frotas com multa1/, 'a quebrada no feriado desconta');
        assert.match(await texto(page.locator('section').first()), /Dias conferidos1 de 6/, 'o dia continua conferido');
        await page.mouse.move(0, 0);
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(saida, `disp-feriado-trabalhou-${nome}.png`) });
        // Limpar a marcação devolve a frota ao feriado
        await celula(page, 4822, dF).click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Limpar marcação' }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
        await celula(page, 4174, dF).click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Limpar marcação' }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
        assert.equal(await page.locator(`.disp-cel.f[data-dia="${dF}"]`).count(), 62, 'sem marcação, volta ao feriado');
        assert.equal([...db.linhas.values()].filter((l) => l.dia === dF).length, 0);

        // Equipe desativada continua desativada em dia de feriado (é a única forma de reativá-la)
        await celula(page, 4052, '2026-11-03').click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Desativar equipe' }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
        assert.ok((await classe(4052, dF)).includes('f'), 'desativar a partir do dia 03 não mexe no feriado do dia 02');
        assert.ok((await classe(4052, '2026-11-03')).includes('d'));
        await celula(page, 4052, '2026-11-03').click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Reativar a equipe' }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });

        // Lista do dia: tudo em feriado, sem botões de marcação
        await page.locator(`[data-ir-dia="${dF}"]`).click();
        await page.getByRole('heading', { name: 'Conferência do dia' }).waitFor();
        assert.equal(await page.locator('[data-feriado="sim"]').count(), 62);
        assert.match(await texto(page.locator('section').first()), /ConferidasFeriadoTodas as frotas · não desconta nada/);
        assert.match(await texto(page.locator('[data-frota="4174"]')), /FeriadoCadastrouNão cadastrou/);
        assert.equal(await page.locator('[data-frota="4174"]').getByRole('button', { name: 'Cadastrou', exact: true }).count(), 1, 'a frota em feriado pode ser marcada se trabalhou');
        await page.getByRole('button', { name: 'Nada a marcar' }).waitFor();
        assert.equal(await page.getByRole('button', { name: 'Marcar como feriado' }).count(), 0);
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(saida, `disp-dia-feriado-${nome}.png`) });
        await semRolagem('dia de feriado');

        // Na lista, a equipe que trabalhou é marcada por cima do feriado
        const l4174 = page.locator('[data-frota="4174"]');
        await l4174.getByRole('button', { name: 'Cadastrou', exact: true }).click();
        await page.locator('[data-frota="4174"][data-trabalhou="sim"]').waitFor();
        const l4822 = page.locator('[data-frota="4822"]');
        await l4822.getByRole('button', { name: 'Não cadastrou' }).click();
        await page.getByRole('button', { name: 'Veículo Quebrado' }).click();
        await page.locator('[data-frota="4822"][data-trabalhou="sim"]').waitFor();
        assert.equal(db.linhas.get(`${dF}|4174`)?.situacao, 'CADASTROU');
        assert.equal(db.linhas.get(`${dF}|4822`)?.causa, 'Veículo Quebrado');
        assert.equal(await page.locator('[data-feriado="sim"]').count(), 60);
        assert.match(await texto(page.locator('section').first()), /ConferidasFeriado2 equipes trabalharam · as outras não descontam nada/);
        assert.match(await texto(l4822), /Veículo Quebrado/);
        assert.equal(await page.getByRole('button', { name: 'Nada a marcar' }).count(), 1, 'quem não trabalhou não precisa de marcação');
        await page.waitForTimeout(100);
        await page.screenshot({ path: path.join(saida, `disp-dia-feriado-trabalhou-${nome}.png`) });
        await semRolagem('dia de feriado com equipes que trabalharam');
        // Desfaz: Limpar marcação nas duas devolve ao feriado
        await l4822.getByRole('button', { name: 'Trocar' }).click();
        await page.getByRole('button', { name: 'Limpar marcação' }).click();
        await l4174.getByRole('button', { name: 'Não cadastrou' }).click();
        await page.getByRole('button', { name: 'Limpar marcação' }).click();
        await page.waitForFunction(() => document.querySelectorAll('[data-feriado="sim"]').length === 62);
        assert.equal([...db.linhas.values()].filter((l) => l.dia === dF).length, 0);

        // Remover o feriado: o dia volta a ficar em falta conferir para todas as frotas
        await page.getByRole('button', { name: 'Remover o feriado' }).click();
        await page.getByRole('button', { name: /Marcar 62 que faltam/ }).waitFor();
        assert.deepEqual(db.feriados, []);
        assert.equal(await page.locator('[data-feriado="sim"]').count(), 0);
        assert.match(await texto(page.locator('section').first()), /Conferidas0 de 62/);

        // Marcar o dia inteiro pela lista (sem marcações, não pergunta nada)
        await page.getByRole('button', { name: 'Marcar como feriado' }).click();
        await page.getByRole('button', { name: 'Remover o feriado' }).waitFor();
        assert.deepEqual(db.feriados, [dF]);

        // Mini calendário: o feriado tem o próprio ponto
        await page.getByTestId('dia-atual').click();
        const calF = page.locator('[data-slot="popover-content"]');
        await calF.getByRole('grid').waitFor();
        await page.waitForTimeout(150);
        const pontos = await calF.locator('.disp-dia-ponto').evaluateAll((els) => els.map((e) => getComputedStyle(e).getPropertyValue('--ponto').trim()));
        assert.equal(pontos.filter((p) => p === '#8794a0').length, 1, 'o feriado tem o próprio ponto cinza');
        await page.keyboard.press('Escape');
        await calF.waitFor({ state: 'detached' });

        // Voltar ao mês e remover pela grade
        await page.getByRole('radio', { name: 'Mês inteiro' }).click();
        await page.getByRole('heading', { name: 'Conferência do mês' }).waitFor();
        await celula(page, 4052, dF).click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Remover o feriado' }).click();
        await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
        assert.deepEqual(db.feriados, []);
        assert.equal(await page.locator(`.disp-cel.p[data-dia="${dF}"]`).count(), 62, 'sem o feriado, o dia fica em falta conferir');

        // Falha no banco: volta como estava e avisa
        db.falhar = true;
        await celula(page, 4052, dF).click();
        await page.locator('[data-slot="popover-content"]').getByRole('button', { name: 'Feriado', exact: true }).click();
        await page.getByRole('alert').waitFor();
        assert.equal(await page.locator(`.disp-cel.f[data-dia="${dF}"]`).count(), 0, 'feriado recusado volta atrás');
        assert.deepEqual(db.feriados, []);
        db.falhar = false;
      }

      // Contestável em amarelo e "Falta conferir" no fundo das pílulas ativas, lado a lado
      await celula(page, 4174, '2026-11-04').click();
      const pop4 = page.locator('[data-slot="popover-content"]');
      await pop4.getByRole('button', { name: 'Atestado' }).click();
      await pop4.waitFor({ state: 'detached' });
      assert.equal(await celula(page, 4174, '2026-11-04').textContent(), 'AT');
      const corDe = (l) => l.evaluate((e) => getComputedStyle(e).backgroundColor);
      assert.equal(await corDe(celula(page, 4174, '2026-11-05')), 'rgb(230, 244, 246)', 'falta conferir com o fundo da pílula ativa');
      assert.equal(await corDe(page.locator('.disp-sigla.p')), await corDe(page.getByRole('button', { name: 'Todas as frotas' })), 'mesma cor da referência');
      await page.mouse.move(0, 0);
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(saida, `disp-pendente-${nome}.png`) });

      // Do cabeçalho do mês para o dia
      await page.locator('[data-ir-dia="2026-11-05"]').click();
      await page.getByRole('heading', { name: 'Conferência do dia' }).waitFor();
      assert.match(page.url(), /visao=dia/);
      assert.match(await texto(page.getByTestId('dia-atual')), /05\/11\/2026/);
      assert.match(await texto(page.locator('section').first()), /Conferidas0 de 62/);
      await page.waitForTimeout(100);
      await page.screenshot({ path: path.join(saida, `disp-dia-${nome}.png`) });
      await semRolagem('dia');

      // Lista do dia: Não cadastrou com motivo
      const linha = page.locator('[data-frota="4822"]');
      await linha.getByRole('button', { name: 'Não cadastrou' }).click();
      await linha.getByRole('button', { name: 'Atraso superior a 4h' }).click();
      await linha.getByText('Atraso superior a 4h').waitFor();
      assert.equal(db.linhas.get('2026-11-05|4822').causa, 'Atraso superior a 4h');
      assert.match(await texto(linha), /-R\$ 864/);
      await linha.getByRole('button', { name: 'Trocar' }).click();
      await linha.getByRole('button', { name: 'Treinamento' }).click();
      await linha.getByText('R$ 0').waitFor();

      // Marcar as que faltam
      await page.getByRole('button', { name: /Marcar 61 que faltam como cadastrou/ }).click();
      await page.getByRole('button', { name: 'Nada a marcar' }).waitFor();
      assert.match(await texto(page.locator('section').first()), /Conferidas62 de 62/);

      // Mini calendário
      await page.getByTestId('dia-atual').click();
      const cal = page.locator('[data-slot="popover-content"]');
      await cal.getByRole('grid').waitFor();
      await page.waitForTimeout(150);
      await cal.locator('.disp-dia-ponto').first().waitFor();
      assert.ok(await cal.locator('.disp-dia-ponto').count() >= 1, 'dia conferido tem ponto');
      await cal.getByRole('button', { name: /mês anterior|previous/i }).click();
      await cal.locator('.disp-dia-ponto').nth(20).waitFor();
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(saida, `disp-calendario-${nome}.png`) });
      assert.equal(await cal.locator('.disp-dia-ponto').count(), 31, 'outubro inteiro conferido');
      await cal.locator('button[data-day]').filter({ hasText: /^30$/ }).click();
      await cal.waitFor({ state: 'detached' });
      assert.match(await texto(page.getByTestId('dia-atual')), /30\/10\/2026/);
      assert.match(await texto(page.locator('section').first()), /Conferidas62 de 62/);

      // Voltar para o mês
      await page.getByRole('radio', { name: 'Mês inteiro' }).click();
      await page.getByRole('heading', { name: 'Conferência do mês' }).waitFor();
      assert.equal(await texto(page.getByTestId('mes-atual')), 'Outubro de 2026', 'volta para o mês do dia que estava aberto');

      // Painel: os totais da planilha recontada, sem os erros dela (novembro: 1 contestável + 61 cadastrou, sem multa)
      await page.goto(urlBase + '/disponibilidade/painel?mes=9');
      const kpis = page.getByTestId('kpis');
      await kpis.waitFor();
      const k = await texto(kpis);
      assert.match(k, /Total do mês-R\$ 7\.776/);
      assert.match(k, /Frotas com multa8/);
      assert.match(k, /Total anual-R\$ 236\.736/);
      assert.match(k, /-69%/);
      assert.match(k, /Atenção/);
      const rank = await texto(page.getByTestId('ranking'));
      assert.match(rank, /Elton14-R\$ 3\.456/);
      assert.match(rank, /Pedro26-R\$ 3\.456/);
      assert.match(rank, /Victor10-R\$ 864/);
      assert.match(rank, /Vinícius12R\$ 0/);
      assert.match(await texto(page.getByTestId('causas')), /Atestado \/ ASO2843%/);
      assert.match(await texto(page.getByTestId('causas')), /Total65100%/);
      assert.match(await texto(page.getByTestId('impacto')), /Elton e Pedro/);
      const top = page.getByTestId('top');
      assert.equal(await top.locator('tbody tr').count(), 5);
      assert.match(await texto(top.locator('tbody tr').first()), /9477.*Pedro.*-R\$ 1\.728/);
      assert.match(await texto(page.getByTestId('frota-operacao')), /Total9100%-R\$ 7\.776/);
      const ev = await texto(page.getByTestId('evolucao'));
      for (const v of ['22.464', '59.616', '34.560', '20.736', '30.240', '36.288', '25.056', '7.776']) assert.ok(ev.includes('-R$ ' + v), 'evolução ' + v);
      // Barras para cima: abril encostado na base, com altura
      const barra = await page.evaluate(() => {
        const c = document.querySelector('[data-mes="3"]').getBoundingClientRect();
        const i = document.querySelector('[data-mes="3"] i').getBoundingClientRect();
        return { daBase: Math.round(c.bottom - i.bottom), altura: Math.round(i.height), topoLivre: Math.round(i.top - c.top) };
      });
      assert.equal(barra.daBase, 0, 'a barra nasce embaixo');
      assert.ok(barra.altura > 150 && barra.topoLivre > 0, 'barra crescendo para cima');
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(saida, `disp-painel-${nome}.png`), fullPage: false });
      await page.setViewportSize({ width: w, height: 1700 });
      await page.screenshot({ path: path.join(saida, `disp-painel-alto-${nome}.png`) });
      await page.setViewportSize({ width: w, height: h });
      await semRolagem('painel');

      // O zoom da página não pode deslocar a dica do gráfico nem a lista do seletor
      if (w >= 900) {
        const barraMes = page.locator('[data-mes="3"]');
        await barraMes.scrollIntoViewIfNeeded();
        const alvo = await barraMes.boundingBox();
        const mx = alvo.x + alvo.width / 2, my = alvo.y + alvo.height / 2;
        await page.mouse.move(mx, my);
        const dica = await page.locator('.disp-dica').boundingBox();
        assert.ok(Math.abs(dica.x - mx - 11) < 4 && Math.abs(dica.y - my - 13) < 4, `dica do gráfico longe do mouse: ${dica.x - mx}, ${dica.y - my}`);
      }
      const seletor = page.getByRole('combobox', { name: 'Supervisão' });
      const s = await seletor.boundingBox();
      await seletor.click();
      const lista = page.getByRole('listbox');
      await lista.waitFor(); await page.waitForTimeout(300);
      const l = await lista.boundingBox();
      const vao = Math.max(l.y - (s.y + s.height), s.y - (l.y + l.height));
      assert.ok(vao > -1 && vao < 12 && Math.abs(l.x - s.x) < 14, `lista solta do seletor: ${JSON.stringify(s)} ${JSON.stringify(l)}`);
      await page.keyboard.press('Escape');
      await lista.waitFor({ state: 'detached' });

      // Clicar no mês do gráfico troca o mês; abril compara com março (+165%)
      await page.locator('[data-mes="3"]').click();
      await kpis.getByText('+165%').waitFor();
      // Filtro de supervisão pelo Select
      await page.getByRole('combobox', { name: 'Supervisão' }).click();
      await page.getByRole('option', { name: 'Elton' }).click();
      const soElton = await texto(page.getByTestId('ranking'));
      assert.match(soElton, /Elton/);
      assert.doesNotMatch(soElton, /Pedro/);
      assert.match(await texto(kpis), /de 14 frotas/);

      // Meta: admin altera
      await page.getByLabel('Meta do mês (R$)').fill('25000');
      await page.getByLabel('Meta do mês (R$)').press('Enter');
      await kpis.getByText('Meta -R$ 25.000').waitFor();
      assert.equal(db.config.meta_mensal, 25000);
      await context.close();
    }

    // Usuário comum: vê a meta, não edita. Marca normalmente.
    {
      const db = banco();
      const { context, page } = await novoContexto(browser, db, 1440, 900, 'USUARIO', ['disponibilidade']);
      page.on('pageerror', (e) => falhas.push(`usuario: ${e.message}`));
      await page.goto(urlBase + '/disponibilidade/painel?mes=9');
      await page.getByTestId('meta-leitura').waitFor();
      // Espera a meta carregar: ler o texto logo ao aparecer o elemento pegava "0" de vez em quando.
      await page.getByTestId('meta-leitura').getByText(/30\.000/).waitFor();
      assert.match(await texto(page.getByTestId('meta-leitura')), /30\.000/);
      assert.equal(await page.locator('input#meta-mes').count(), 0, 'sem campo de meta');
      assert.equal(db.escritas.filter((e) => 'meta' in e).length, 0);
      await page.setViewportSize({ width: 1440, height: 1700 });
      await page.screenshot({ path: path.join(saida, 'disp-painel-usuario.png') });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole('link', { name: 'Conferência' }).click();
      await page.getByRole('heading', { name: 'Conferência do mês' }).waitFor();
      await context.close();
    }

    // Sem o módulo: nem menu nem rota
    {
      const db = banco();
      const { context, page } = await novoContexto(browser, db, 1280, 800, 'USUARIO', []);
      await page.goto(urlBase + '/disponibilidade');
      await page.waitForURL((u) => u.pathname === '/');
      assert.equal(await page.getByRole('link', { name: 'Conferência' }).count(), 0);
      await context.close();
    }

    assert.deepEqual(falhas, []);
    console.log('PASSOU');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('FALHOU:', e.stack); process.exit(1); });
