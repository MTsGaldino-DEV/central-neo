// Migration 062 (linhas por serviço na fila) em transação SEMPRE desfeita. Só carrega a 062: não usa migrar.cjs.
// Rode antes de aplicar; depois de aplicada, o teste vale sobre o banco real. Não deixa nada no banco.
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..');
const postgres = require(path.join(raiz, '../traceone/frontend/node_modules/postgres'));
const env = Object.fromEntries(fs.readFileSync(path.join(raiz, '.env'), 'utf8').split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const migracao = fs.readFileSync(path.join(raiz, 'supabase/migrations/062_fila_linhas.sql'), 'utf8');
const sql = postgres(env.NEO_DATABASE_URL, { ssl: 'require', prepare: false, onnotice: () => {} });
const DESFEITO = 'DESFEITO: fim do teste';

(async () => {
  try {
    await sql.begin(async (t) => {
      const [{ aplicada }] = await t`select to_regclass('public.neo_nsis_partes') is not null as aplicada`;
      const somar = async () => (await t`select count(*)::int itens, coalesce(sum(valor_inicial),0)::text pedido,
        coalesce(sum(valor_final),0)::text pago from public.neo_nsis_itens`)[0];
      const antes = await somar();
      const [{ servicos }] = await t`select count(*)::int servicos from public.neo_nsis`;
      const [{ duplos }] = await t`select count(*)::int duplos from (select servico from public.neo_nsis_itens
        where nsmp is not null group by servico having count(distinct nsmp) > 1) x`;
      if (!aplicada) await t.unsafe(migracao);

      // (a) nada se perde; cada NSMP de um serviço vira uma linha
      assert.deepEqual(await somar(), antes, 'itens e valores não mudam');
      const [{ linhas, extras }] = await t`select (select count(*) from public.neo_vw_nsis)::int linhas,
        (select count(*) from public.neo_nsis_partes)::int extras`;
      assert.equal(linhas, servicos + extras);
      if (!aplicada) assert.ok(extras >= duplos, 'os serviços com duas NSMP ganharam linha');
      const [{ mistas }] = await t`select count(*)::int mistas from public.neo_vw_nsis where nsmps like '%,%'`;
      assert.equal(mistas, 0, 'nenhuma linha fica com duas NSMP');
      const [opcoes] = await t`select reloptions from pg_class where oid = 'public.neo_vw_nsis'::regclass`;
      assert.ok(opcoes.reloptions.includes('security_invoker=true'), 'a view continua respeitando a RLS');

      // (b) painel não soma o mesmo item em duas linhas
      const [{ p }] = await t`select public.neo_painel_fechamento('2000-01-01', '2100-01-01') as p`;
      const meses = p.meses.reduce((s, m) => s + Number(m.pedido_us), 0);
      assert.ok(Math.abs(meses - Number(p.totais.pedido_us)) < 0.01, `meses (${meses}) = total (${p.totais.pedido_us})`);

      // usuário com o módulo (admin), passando pela RLS
      const [frota] = await t`select frota::text frota, supervisor from public.neo_disp_frotas where supervisor is not null limit 1`;
      const [acesso] = await t`select user_id from public.neo_acessos where ativo and papel = 'ADMIN' limit 1`;
      await t`select set_config('request.jwt.claim.sub', ${acesso.user_id}, true), set_config('request.jwt.claims', ${JSON.stringify({ sub: acesso.user_id, role: 'authenticated' })}, true)`;
      await t.unsafe('set local role authenticated');

      const linhasDe = async (s) => t`select * from public.neo_vw_nsis where servico = ${s} order by parte`;
      const falha = async (fn, padrao) => {
        await t.unsafe('savepoint x');
        await assert.rejects(fn, padrao);
        await t.unsafe('rollback to savepoint x');
      };

      // (c) duplicar: linha nova vazia, a primeira não muda
      const S = 'TESTE-062-A';
      await t`insert into public.neo_nsis (servico, origem, fluxo_novo, tipo_serv, data_lancamento_sf) values (${S}, 'MANUAL', true, 'NSIS', '2026-12-01')`;
      await t`insert into public.neo_nsis_itens (servico, descricao, quantidade, valor_inicial, valor_final, equipe, nsmp, nspr, fatura)
        values (${S}, 'item', 1, 1, 1, ${frota.frota}, 'T062-M1', 'T062-P1', 'AP 1')`;
      let [l1] = await linhasDe(S);
      assert.equal(l1.etapa, 'FATURADA');
      assert.equal(l1.supervisor, frota.supervisor, 'equipe da frota grava o supervisor');
      const [{ nova }] = await t`select public.neo_duplicar_linha(${S}) as nova`;
      assert.equal(nova, 2);
      let ls = await linhasDe(S);
      assert.deepEqual(ls.map((l) => [l.parte, l.posicao, Number(l.qtd_partes), l.etapa]), [[1, 1, 2, 'FATURADA'], [2, 2, 2, 'A_FECHAR']]);
      assert.equal(ls[1].supervisor, null);
      assert.equal(ls[1].data_lancamento_sf, null);
      await falha(() => t`select public.neo_duplicar_linha(${S})`, /linha em branco/);

      // (d) a linha 2 anda sozinha
      await t`insert into public.neo_nsis_itens (servico, parte, descricao, quantidade, valor_inicial, equipe, nsmp)
        values (${S}, 2, 'item 2', 1, 2, ${frota.frota}, 'T062-M2')`;
      ls = await linhasDe(S);
      assert.deepEqual(ls.map((l) => [l.etapa, l.nsmps]), [['FATURADA', 'T062-M1'], ['AGUARDANDO_NSPR', 'T062-M2']]);
      assert.equal(ls[1].supervisor, frota.supervisor);
      // equipe fora das frotas não apaga o supervisor digitado
      await t`update public.neo_nsis_partes set supervisor_equipe = 'Digitado' where servico = ${S} and parte = 2`;
      await t`update public.neo_nsis_itens set equipe = '999999' where servico = ${S} and parte = 2`;
      assert.equal((await linhasDe(S))[1].supervisor, 'Digitado');

      // (e) mover de etapa só mexe na linha pedida
      await t`select public.neo_mover_etapa(${S}, 'A_FECHAR', 2)`;
      ls = await linhasDe(S);
      assert.deepEqual(ls.map((l) => [l.etapa, Number(l.qtd_itens)]), [['FATURADA', 1], ['A_FECHAR', 0]]);

      // (f) excluir a linha 1 mantém a outra, que passa a ser a 1
      await t`insert into public.neo_nsis_itens (servico, parte, descricao, quantidade, valor_inicial, equipe, nsmp)
        values (${S}, 2, 'item 2', 1, 2, ${frota.frota}, 'T062-M2')`;
      await t`select public.neo_excluir_nsis(${S}, 1)`;
      ls = await linhasDe(S);
      assert.deepEqual(ls.map((l) => [l.parte, Number(l.qtd_partes), l.nsmps, l.etapa]), [[1, 1, 'T062-M2', 'AGUARDANDO_NSPR']]);
      await falha(() => t`select public.neo_excluir_nsis(${S}, 7)`, /não encontrada/);
      await t`select public.neo_excluir_nsis(${S}, 1)`;
      assert.equal((await linhasDe(S)).length, 0, 'excluir a única linha apaga o serviço');

      // (g) importação: uma linha por NSMP/NSMC, sem duplicar ao repetir
      const item = (servico, extra) => ({ servico, tipo_serv: 'NSRI', nsmp: null, nspr: null, equipe: null, descricao: 'd',
        valor_inicial: null, us_adicional: null, valor_final: null, termino: null, fatura: null, observacao: null, item_observacao: null, ...extra });
      const R = 'TESTE-062-R';
      const planilha = t.json([
        item(R, { nsmp: 'T062-C1', nspr: 'T062-C1', equipe: frota.frota, valor_inicial: 0.564, valor_final: 0.564, fatura: 'AP 2', observacao: 'APOIO · equipe 1' }),
        item(R, { nsmp: 'T062-C2', nspr: 'T062-C2', equipe: frota.frota, valor_inicial: 0.094, valor_final: 0.094, item_observacao: 'obs' }),
        item('TESTE-062-V', { descricao: 'PAGO NA FATURA' }),
      ]);
      const importar = async () => (await t`select public.neo_importar_historico(${planilha}) as r`)[0].r;
      assert.deepEqual(await importar(), { nsis_criadas: 2, itens_criados: 2, itens_ja_existentes: 0 });
      assert.deepEqual(await importar(), { nsis_criadas: 0, itens_criados: 0, itens_ja_existentes: 2 });
      ls = await linhasDe(R);
      assert.deepEqual(ls.map((l) => [l.tipo_serv, l.nsmps, l.nsprs, l.etapa, l.supervisor, l.observacao]), [
        ['NSRI', 'T062-C1', 'T062-C1', 'FATURADA', frota.supervisor, 'APOIO · equipe 1'],
        ['NSRI', 'T062-C2', 'T062-C2', 'AGUARDANDO_FATURA', frota.supervisor, 'APOIO · equipe 1'],
      ]);
      const [v] = await linhasDe('TESTE-062-V');
      assert.deepEqual([v.etapa, v.observacao, v.tipo_serv], ['A_FECHAR', 'PAGO NA FATURA', 'NSRI']);

      // (h) histórico em serviço que veio do GDIS sem itens: ocupa a linha 1 e sai do fluxo novo
      const G = 'TESTE-062-G';
      await t`insert into public.neo_nsis (servico, origem, fluxo_novo, tipo_serv) values (${G}, 'RELATORIO', true, 'NSIS')`;
      await t`select public.neo_importar_historico(${t.json([item(G, { tipo_serv: 'NSIS', nsmp: 'T062-G1', nspr: 'P', fatura: 'AP 3', valor_inicial: 1 })])})`;
      ls = await linhasDe(G);
      assert.deepEqual(ls.map((l) => [l.parte, l.etapa, l.fluxo_novo]), [[1, 'FATURADA', false]]);

      const [resumo] = await t`select public.neo_resumo_fechamento() as r`;
      assert.equal(resumo.r.total, Object.values(resumo.r.etapas).reduce((a, b) => a + b, 0), 'total = soma das etapas');

      throw new Error(DESFEITO);
    });
  } catch (e) {
    if (e.message !== DESFEITO) { console.error(e); process.exitCode = 1; return; }
    console.log('OK: separação das NSMP, painel sem soma dobrada, duplicar, mover, excluir linha, supervisor e importação (tudo desfeito).');
  } finally {
    await sql.end();
  }
})();
