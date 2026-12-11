/**
 * lib/fechamentoPlanilhas.ts — Leitura das planilhas do fechamento de NSIS.
 * Funções puras (sem Supabase), testáveis direto com os arquivos reais.
 */
import * as XLSX from 'xlsx';
import { lerNumero, normalizarAP } from './fechamentoFormato';

export { lerNumero, normalizarAP } from './fechamentoFormato';

export interface LinhaRelatorioNsis {
  servico: string;
  /** coluna "Tipo de Serv." do GDIS: NSIS, NSRI, MULTIFUNCIONAL… */
  tipo_serv: string;
  referencia: string | null;
  localidade: string | null;
  endereco: string | null;
  pedido_em: string | null;
  termino: string | null;
  resp: string | null;
  matricula: string | null;
  nome: string | null;
  tempo_deslocamento: string | null;
  tempo_execucao: string | null;
  prazo_legal: string | null;
  observacao: string | null;
  zona: string | null;
  referencia_local: string | null;
}

export interface LeituraRelatorio {
  linhas: LinhaRelatorioNsis[];
  totalLinhas: number;
  ignoradas: { motivo: string; qtd: number }[];
  periodo: string | null;
  erro?: string;
}

/** Valores da coluna Resp. do GDIS que entram na importação (em maiúsculas). */
export const RESP_ACEITOS: string[] = ['CONTRATADA', 'MULTIFUNCIONAL'];

function normalizarCabecalho(h: unknown): string {
  return String(h ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function texto(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/ /g, ' ').trim();
  return s ? s : null;
}

/** Número de serviço/NSMP vindo como número do Excel: 207809115 (sem ".0"). */
function codigo(v: unknown): string | null {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(v);
  return texto(v);
}

/**
 * Data do GDIS em horário de Brasília. Aceita "13/10/2026 12:20", "13/10/2026"
 * e o serial de data do Excel. Nunca lê como MM/DD.
 */
export function lerDataHora(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const p = (n: number) => String(n).padStart(2, '0');
  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    return `${raw.getFullYear()}-${p(raw.getMonth() + 1)}-${p(raw.getDate())}T${p(raw.getHours())}:${p(raw.getMinutes())}:00-03:00`;
  }
  if (typeof raw === 'number') {
    // serial do Excel: dias desde 1899-12-30; a fração é a hora
    const ms = Math.round((raw - 25569) * 864e5);
    const d = new Date(ms);
    if (Number.isNaN(d.getTime()) || d.getUTCFullYear() < 1990 || d.getUTCFullYear() > 2100) return null;
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00-03:00`;
  }
  const s = String(raw).trim();
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (dmy) {
    const [, d, m, a, hh, mm] = dmy;
    return `${a}-${p(+m)}-${p(+d)}T${p(+(hh ?? 0))}:${mm ?? '00'}:00-03:00`;
  }
  const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/);
  if (ymd) {
    const [, a, m, d, hh, mm] = ymd;
    return `${a}-${m}-${d}T${hh ?? '00'}:${mm ?? '00'}:00-03:00`;
  }
  return null;
}

/**
 * Lê o relatório "Serviços Executados - Completo" do GDIS. O cabeçalho não
 * fica na primeira linha (vem depois do bloco de filtros), então procuramos a
 * linha que tem "Serviço" e "Término". Entram todos os tipos de serviço, só
 * os de responsabilidade da CONTRATADA ou MULTIFUNCIONAL (RESP_ACEITOS).
 */
export function lerRelatorioNsis(buffer: ArrayBuffer): LeituraRelatorio {
  const wb = XLSX.read(buffer, { type: 'array', raw: true, codepage: 1252 });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const dados = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null }) as unknown[][];

  let iCab = -1;
  for (let i = 0; i < Math.min(dados.length, 60); i++) {
    const cab = (dados[i] ?? []).map(normalizarCabecalho);
    if (cab.includes('servico') && cab.includes('termino')) {
      iCab = i;
      break;
    }
  }
  if (iCab === -1) {
    return { linhas: [], totalLinhas: 0, ignoradas: [], periodo: null,
      erro: 'Não encontrei o cabeçalho com "Serviço" e "Término". Confira se é o relatório "Serviços Executados" do GDIS.' };
  }

  const cab = (dados[iCab] ?? []).map(normalizarCabecalho);
  const col = (nome: string, ocorrencia = 0) => {
    let achados = -1;
    for (let i = 0; i < cab.length; i++) {
      if (cab[i] === nome && ++achados === ocorrencia) return i;
    }
    return -1;
  };
  const C = {
    servico: col('servico'),
    referencia: col('referencia'),
    endereco: col('endereco'),
    pedido: col('pedido'),
    termino: col('termino'),
    resp: col('resp'),
    matricula: col('matricula'),
    nome: col('nome'),
    deslocamento: col('tempo deslocamento'),
    execucao: col('tempo execucao'),
    prazo: col('atendimento prazo legal'),
    tipoServ: col('tipo de serv'),
    observacao: col('observacao'),
    zona: col('tipo'),
    referenciaLocal: col('referencia', 1),
  };
  if (C.tipoServ === -1) {
    return { linhas: [], totalLinhas: 0, ignoradas: [], periodo: null,
      erro: 'A coluna "Tipo de Serv." não foi encontrada: sem ela não dá para saber o tipo de cada serviço.' };
  }

  // Período do relatório: as linhas "No período de" / data / "a" / data
  let periodo: string | null = null;
  for (let i = 0; i < iCab - 1; i++) {
    if (normalizarCabecalho(dados[i]?.[0]).startsWith('no periodo de')) {
      const ini = texto(dados[i + 1]?.[0]);
      const fim = texto(dados[i + 3]?.[0]);
      if (ini && fim) periodo = `${ini.slice(0, 10)} a ${fim.slice(0, 10)}`;
    }
  }

  const val = (linha: unknown[], i: number) => (i >= 0 ? linha[i] : null);
  const linhas: LinhaRelatorioNsis[] = [];
  const contagem = new Map<string, number>();
  const ignorar = (motivo: string) => contagem.set(motivo, (contagem.get(motivo) ?? 0) + 1);
  const vistos = new Set<string>();
  let totalLinhas = 0;

  for (let i = iCab + 1; i < dados.length; i++) {
    const linha = dados[i] ?? [];
    const servico = codigo(val(linha, C.servico));
    if (!servico || !/^\d+$/.test(servico)) continue;
    totalLinhas++;

    const tipo = (texto(val(linha, C.tipoServ)) ?? '').toUpperCase();
    if (!tipo) { ignorar('Tipo de Serv. vazio'); continue; }
    const resp = (texto(val(linha, C.resp)) ?? '').toUpperCase();
    if (C.resp !== -1 && !RESP_ACEITOS.includes(resp)) { ignorar(`Responsável ${resp || 'vazio'}`); continue; }
    if (vistos.has(servico)) { ignorar('Serviço repetido no arquivo'); continue; }
    vistos.add(servico);

    const referencia = texto(val(linha, C.referencia));
    linhas.push({
      servico,
      tipo_serv: tipo,
      referencia,
      localidade: referencia?.match(/^\d{4}/)?.[0] ?? null,
      endereco: texto(val(linha, C.endereco)),
      pedido_em: lerDataHora(val(linha, C.pedido)),
      termino: lerDataHora(val(linha, C.termino)),
      resp: resp || null,
      matricula: texto(val(linha, C.matricula))?.toLowerCase() ?? null,
      nome: texto(val(linha, C.nome)),
      tempo_deslocamento: texto(val(linha, C.deslocamento)),
      tempo_execucao: texto(val(linha, C.execucao)),
      prazo_legal: texto(val(linha, C.prazo)),
      observacao: texto(val(linha, C.observacao)),
      zona: texto(val(linha, C.zona)),
      referencia_local: texto(val(linha, C.referenciaLocal)),
    });
  }

  return {
    linhas,
    totalLinhas,
    ignoradas: [...contagem.entries()].map(([motivo, qtd]) => ({ motivo, qtd })).sort((a, b) => b.qtd - a.qtd),
    periodo,
  };
}

// ─── Planilha de controle (abas de NSIS e de NSRI) ─────────────────────

export interface LinhaHistorico {
  servico: string;
  tipo_serv: 'NSIS' | 'NSRI';
  /** NSIS: NSMP; NSRI: NSMC (a linha da fila é o serviço + este número) */
  nsmp: string | null;
  equipe: string | null;
  descricao: string | null;
  valor_inicial: number | null;
  nspr: string | null;
  us_adicional: number | null;
  valor_final: number | null;
  termino: string | null;
  fatura: string | null;
  /** observação do serviço (NSRI: linhas "APOIO" e "PAGO NA FATURA") */
  observacao: string | null;
  /** observação do item */
  item_observacao: string | null;
}

export interface LeituraHistorico {
  /** abas lidas */
  aba: string | null;
  linhas: LinhaHistorico[];
  comItem: number;
  aFechar: number;
  nsisDistintas: number;
  nsriDistintas: number;
  erro?: string;
}

type Matriz = unknown[][];

/** Linha do cabeçalho (nas 20 primeiras) que tem todas as colunas pedidas, com os nomes normalizados. */
function acharCabecalho(dados: Matriz, ...colunas: string[]): { linha: number; cab: string[] } | null {
  for (let i = 0; i < Math.min(dados.length, 20); i++) {
    const cab = (dados[i] ?? []).map(normalizarCabecalho);
    if (colunas.every((c) => cab.includes(c))) return { linha: i, cab };
  }
  return null;
}

const coluna = (cab: string[], ...nomes: string[]) => cab.findIndex((h) => nomes.includes(h));
const celula = (l: unknown[], i: number) => (i >= 0 ? l[i] : null);
const apropriacao = (v: unknown) => (texto(v) ? normalizarAP(texto(v)!) : null);

/** Aba "MANUTENÇÃO - 211 NSIS". O "-ok" da equipe era a marca de conferido e não faz parte do número. */
function lerAbaNsis(dados: Matriz): LinhaHistorico[] | null {
  const achado = acharCabecalho(dados, 'servico', 'nsmp');
  if (!achado) return null;
  const { cab, linha } = achado;
  const C = {
    servico: coluna(cab, 'servico'),
    nsmp: coluna(cab, 'nsmp'),
    equipe: coluna(cab, 'n do equipe', 'no do equipe', 'n da equipe', 'equipe'),
    descricao: coluna(cab, 'tipo de servico'),
    valorInicial: coluna(cab, 'valor inicial'),
    nspr: coluna(cab, 'nspr'),
    usAdicional: coluna(cab, 'us adicional'),
    valorFinal: coluna(cab, 'valor final'),
    termino: coluna(cab, 'dt execucao', 'data execucao'),
    fatura: coluna(cab, 'apropriacao fatura', 'apropriacao', 'fatura'),
  };

  const linhas: LinhaHistorico[] = [];
  for (const l of dados.slice(linha + 1)) {
    const servico = codigo(celula(l, C.servico));
    if (!servico || !/^\d+$/.test(servico)) continue;
    linhas.push({
      servico,
      tipo_serv: 'NSIS',
      nsmp: codigo(celula(l, C.nsmp)),
      equipe: codigo(celula(l, C.equipe))?.replace(/\s*-?\s*ok$/i, '') ?? null,
      descricao: texto(celula(l, C.descricao)),
      valor_inicial: lerNumero(celula(l, C.valorInicial)),
      nspr: codigo(celula(l, C.nspr)),
      us_adicional: lerNumero(celula(l, C.usAdicional)),
      valor_final: lerNumero(celula(l, C.valorFinal)),
      termino: lerDataHora(celula(l, C.termino)),
      fatura: apropriacao(celula(l, C.fatura)),
      observacao: null,
      item_observacao: null,
    });
  }
  return linhas;
}

/**
 * Aba "MANUTENÇÃO - 211 TRAFO": as NSRI, com a NSMC na coluna NS (que vale também como NSPR).
 *  - "a/b" na NS são duas NSMC: o valor fica na primeira (a planilha só traz a soma) e a segunda entra com 0;
 *  - NS com texto ("APOIO", "PAGO NA FATURA") ou vazia, sem valor, não vira linha de cobrança: o texto vai para a observação;
 *  - EQUIPE que não é um número de equipe (reserva de 10 dígitos, "exec") vai para a observação do item.
 */
function lerAbaNsri(dados: Matriz): LinhaHistorico[] | null {
  const achado = acharCabecalho(dados, 'ns', 'n do servico');
  if (!achado) return null;
  const { cab, linha } = achado;
  const C = {
    nsmc: coluna(cab, 'ns'),
    servico: coluna(cab, 'n do servico'),
    equipe: coluna(cab, 'equipe'),
    valorInicial: coluna(cab, 'us inicial'),
    situacao: coluna(cab, 'situacao'),
    valorFinal: coluna(cab, 'valor final'),
    termino: coluna(cab, 'dt execucao', 'data execucao'),
    fatura: coluna(cab, 'apropriacao'),
  };

  const porServico = new Map<string, { itens: LinhaHistorico[]; notas: string[]; termino: string | null }>();
  for (const l of dados.slice(linha + 1)) {
    const servico = codigo(celula(l, C.servico));
    if (!servico || !/^\d+$/.test(servico)) continue;
    let grupo = porServico.get(servico);
    if (!grupo) porServico.set(servico, (grupo = { itens: [], notas: [], termino: null }));

    const ns = codigo(celula(l, C.nsmc)) ?? '';
    const numeros = ns.match(/^(\d{6,})\s*(?:\/\s*(\d{6,}))?\s*\D{0,2}$/);
    const bruta = codigo(celula(l, C.equipe));
    const equipe = bruta?.match(/^(\d{3,6})(\s*-?\s*[a-z]{2,3})?$/i)?.[1] ?? null;
    const situacao = texto(celula(l, C.situacao));
    const valorInicial = lerNumero(celula(l, C.valorInicial));
    const valorFinal = lerNumero(celula(l, C.valorFinal));
    const termino = lerDataHora(celula(l, C.termino));
    grupo.termino ??= termino;

    if (!numeros && valorInicial === null && valorFinal === null) {
      const partes = [ns === '-' ? null : ns, situacao].filter((v): v is string => !!v);
      if (partes.length && partes[0].toLowerCase() === partes[1]?.toLowerCase()) partes.pop();
      if (equipe) partes.push(`equipe ${equipe}`);
      const nota = partes.join(' · ');
      if (nota && !grupo.notas.includes(nota)) grupo.notas.push(nota);
      continue;
    }

    const base: LinhaHistorico = {
      servico,
      tipo_serv: 'NSRI',
      nsmp: numeros?.[1] ?? null,
      nspr: numeros?.[1] ?? null,
      equipe,
      descricao: situacao ?? 'NSRI da planilha de controle',
      valor_inicial: valorInicial ?? (numeros ? null : valorFinal),
      us_adicional: null,
      valor_final: valorFinal,
      termino,
      fatura: apropriacao(celula(l, C.fatura)),
      observacao: null,
      item_observacao: bruta && !equipe ? `EQUIPE na planilha: ${bruta}` : null,
    };
    grupo.itens.push(base);
    if (numeros?.[2]) {
      grupo.itens.push({
        ...base,
        nsmp: numeros[2],
        nspr: numeros[2],
        valor_inicial: valorInicial === null ? null : 0,
        valor_final: valorFinal === null ? null : 0,
        item_observacao: `Valor somado na NSMC ${numeros[1]}`,
      });
    }
  }

  const linhas: LinhaHistorico[] = [];
  for (const [servico, g] of porServico) {
    const observacao = g.notas.join(' | ') || null;
    if (g.itens.length) {
      linhas.push(...g.itens.map((it) => ({ ...it, observacao })));
    } else {
      linhas.push({
        servico, tipo_serv: 'NSRI', nsmp: null, nspr: null, equipe: null, descricao: observacao ?? 'NSRI da planilha de controle',
        valor_inicial: null, us_adicional: null, valor_final: null, termino: g.termino, fatura: null, observacao, item_observacao: null,
      });
    }
  }
  return linhas;
}

/**
 * Lê a planilha "controle de nsmc": a aba de NSIS e a de NSRI ("TRAFO"). As outras ficam de fora.
 */
export function lerPlanilhaHistorico(buffer: ArrayBuffer): LeituraHistorico {
  // sem cellDates: a data vem como serial do Excel e é convertida sem fuso
  const wb = XLSX.read(buffer, { type: 'array' });
  const vazia = { aba: null, linhas: [], comItem: 0, aFechar: 0, nsisDistintas: 0, nsriDistintas: 0 };
  const matriz = (nome: string) => XLSX.utils.sheet_to_json(wb.Sheets[nome], { header: 1, raw: true, defval: null }) as Matriz;
  const abas = ([['nsis', lerAbaNsis], ['trafo', lerAbaNsri]] as const).flatMap(([marca, ler]) => {
    const nome = wb.SheetNames.find((n) => normalizarCabecalho(n).includes(marca));
    return nome ? [{ nome, linhas: ler(matriz(nome)) }] : [];
  });
  if (abas.length === 0) {
    return { ...vazia, erro: `Não encontrei a aba de NSIS nem a de NSRI (TRAFO). Abas do arquivo: ${wb.SheetNames.join(', ')}.` };
  }
  const semCabecalho = abas.find((a) => a.linhas === null);
  if (semCabecalho) {
    return { ...vazia, aba: semCabecalho.nome, erro: `Não encontrei o cabeçalho esperado na aba "${semCabecalho.nome}".` };
  }

  const linhas = abas.flatMap((a) => a.linhas!);
  const comItem = linhas.filter((l) => l.nsmp || l.valor_inicial !== null).length;
  const distintas = (tipo: LinhaHistorico['tipo_serv']) => new Set(linhas.filter((l) => l.tipo_serv === tipo).map((l) => l.servico)).size;
  return {
    aba: abas.map((a) => a.nome).join(' e '),
    linhas,
    comItem,
    aFechar: linhas.length - comItem,
    nsisDistintas: distintas('NSIS'),
    nsriDistintas: distintas('NSRI'),
  };
}
