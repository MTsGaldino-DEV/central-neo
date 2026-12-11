// Leitura da planilha de controle: abas de NSIS e de NSRI (211 TRAFO), uma linha por NSMP/NSMC.
// Passe o caminho da planilha real como argumento para ver os totais dela.
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const XLSX = require('xlsx');

const srcDir = path.join(__dirname, '..', 'src', 'lib');
const cache = {};
function carregar(arquivo) {
  if (cache[arquivo]) return cache[arquivo].exports;
  const js = ts.transpileModule(fs.readFileSync(arquivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  cache[arquivo] = mod;
  const req = (id) => {
    if (id === 'xlsx') return XLSX;
    if (id.startsWith('./')) return carregar(path.join(srcDir, `${id.slice(2)}.ts`));
    return require(id);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const { lerPlanilhaHistorico } = carregar(path.join(srcDir, 'fechamentoPlanilhas.ts'));
const ler = (buf) => lerPlanilhaHistorico(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

const wb = XLSX.utils.book_new();
const aba = (nome, linhas) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(linhas), nome);
aba('MANUTENÇÃO - 211 TRAFO', [
  ['CONTROLE'], ['SUBTOTAL'],
  ['NS', 'Nº do serviço', 'EQUIPE', 'US INICIAL', 'SITUAÇÃO', 'VALOR FINAL', 'DT EXECUÇÃO', 'APROPRIAÇÃO '],
  [60000001, 200000001, '4627-OK', 0.564, 'ENVIADO PRA CEMIG', '0,564', '10/10/2026', 'AP 1'],
  [60000002, 200000001, '4627OK', 0.094, 'ENVIADO PRA CEMIG', 0.094, '10/10/2026', ''],
  ['APOIO', 200000001, '8180', '', 'apoio na troca', '', '', ''],
  ['58765618/58765821', 200000002, '79850', 0.72, 'PAGO', 0.72, '', 'AP 2'],
  ['PAGO NA FATURA', 200000003, '8592', '', 'PAGO NA FATURA', '', '', ''],
  ['59460673-', 200000004, '1301667916', 0.6, '', '', '', ''],
]);
aba('MANUTENÇÃO - 211 NSIS', [
  ['CONTROLE'], ['SUBTOTAL'],
  ['Serviço', 'NSMP', 'Nº do equipe', 'Tipo de Serviço', 'VALOR INICIAL ', 'NSPR', 'US ADICIONAL', 'VALOR FINAL', 'DT EXECUÇÃO', 'APROPRIAÇÃO/FATURA'],
  [100000001, 58000001, '4404-ok', 'poda', 0.1, 58000002, '', 0.1, '', 'AP 3'],
]);
aba('MANUTENÇÃO - 211 TRIPSAVER', [['NS', 'Nº do serviço'], [57000001, 300000001]]);

const r = ler(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
assert.equal(r.erro, undefined);
assert.equal(r.aba, 'MANUTENÇÃO - 211 NSIS e MANUTENÇÃO - 211 TRAFO');
assert.deepEqual([r.nsisDistintas, r.nsriDistintas, r.comItem, r.aFechar], [1, 4, 6, 1]);
assert.ok(!r.linhas.some((l) => l.servico === '300000001'), 'TRIPSAVER fica de fora');
const de = (s) => r.linhas.filter((l) => l.servico === s);

const [nsis] = de('100000001');
assert.deepEqual([nsis.tipo_serv, nsis.nsmp, nsis.equipe, nsis.observacao], ['NSIS', '58000001', '4404', null]);

const a = de('200000001');
assert.equal(a.length, 2, 'APOIO não vira linha própria quando o serviço já tem NSMC');
assert.deepEqual(a.map((l) => [l.tipo_serv, l.nsmp, l.nspr, l.equipe, l.valor_inicial, l.valor_final, l.fatura]), [
  ['NSRI', '60000001', '60000001', '4627', 0.564, 0.564, 'AP 1'],
  ['NSRI', '60000002', '60000002', '4627', 0.094, 0.094, null],
]);
assert.equal(a[0].descricao, 'ENVIADO PRA CEMIG');
assert.equal(a[0].termino, '2026-10-10T00:00:00-03:00');
assert.equal(a[1].observacao, 'APOIO · apoio na troca · equipe 8180');

const b = de('200000002');
assert.deepEqual(b.map((l) => [l.nsmp, l.valor_inicial, l.valor_final, l.equipe, l.fatura]), [
  ['58765618', 0.72, 0.72, '79850', 'AP 2'],
  ['58765821', 0, 0, '79850', 'AP 2'],
]);
assert.equal(b[1].item_observacao, 'Valor somado na NSMC 58765618');

const [c] = de('200000003');
assert.deepEqual([c.nsmp, c.valor_inicial, c.observacao], [null, null, 'PAGO NA FATURA · equipe 8592']);

const [d] = de('200000004');
assert.deepEqual([d.nsmp, d.equipe, d.descricao], ['59460673', null, 'NSRI da planilha de controle']);
assert.equal(d.item_observacao, 'EQUIPE na planilha: 1301667916');

console.log('OK: abas de NSIS e NSRI, NSMC dupla, APOIO / PAGO NA FATURA, equipe que não é número.');

if (process.argv[2]) {
  const real = ler(fs.readFileSync(process.argv[2]));
  console.log(JSON.stringify({ aba: real.aba, linhas: real.linhas.length, nsis: real.nsisDistintas, nsri: real.nsriDistintas, comItem: real.comItem, aFechar: real.aFechar, erro: real.erro }));
}
