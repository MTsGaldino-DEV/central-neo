// Leitura e gravação da disponibilidade da frota no CENTRAL-NEO. A proteção de verdade é a RLS (migration 054).
import { supabase } from './supabase';
import type { ConfigDisp, EstadoEquipe, Frota, Lancamento, Ocorrencia } from './disponibilidadeRegras';

export async function lerFrotas(): Promise<Frota[]> {
  const { data, error } = await supabase.from('neo_disp_frotas').select('*').eq('ativo', true).order('ordem');
  if (error) throw error;
  return (data ?? []) as Frota[];
}

/** `mes` de 0 a 11. */
export async function lerMes(ano: number, mes: number): Promise<Lancamento[]> {
  const { data, error } = await supabase.rpc('neo_disp_mes', { p_ano: ano, p_mes: mes + 1 });
  if (error) throw error;
  // O banco manda a origem; AUTO = folga de fim de escala preenchida sozinha (migration 060).
  return ((data ?? []) as (Lancamento & { origem?: string })[]).map(({ origem, ...l }) => (origem === 'AUTO' ? { ...l, automatica: true } : l));
}

/** Preenche como folga de fim de escala os sábados e domingos ainda sem marcação, até hoje. Devolve quantas linhas criou. */
export async function preencherFimDeSemana(): Promise<number> {
  const { data, error } = await supabase.rpc('neo_disp_preencher_fim_de_semana');
  if (error) throw error;
  return Number(data ?? 0);
}

export async function lerAno(ano: number): Promise<Ocorrencia[]> {
  const { data, error } = await supabase.rpc('neo_disp_ano', { p_ano: ano });
  if (error) throw error;
  return (data ?? []) as Ocorrencia[];
}

export async function lerConfig(): Promise<ConfigDisp> {
  const { data, error } = await supabase.from('neo_disp_config').select('valor_ocorrencia, meta_mensal').eq('id', 1).single();
  if (error) throw error;
  return { valor_ocorrencia: Number(data.valor_ocorrencia), meta_mensal: Number(data.meta_mensal) };
}

/** Só o ADMIN passa pela RLS; sem linha devolvida, a alteração foi recusada. */
export async function salvarMeta(meta: number): Promise<void> {
  const { data, error } = await supabase.from('neo_disp_config').update({ meta_mensal: meta }).eq('id', 1).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Só o administrador pode alterar a meta.');
}

export async function marcar(linhas: Lancamento[]): Promise<void> {
  const { error } = await supabase.from('neo_disp_lancamentos').upsert(linhas, { onConflict: 'dia,frota' });
  if (error) throw error;
}

/** Todas as mudanças de estado das equipes (poucas linhas: só existe quando alguém desativa ou reativa). */
export async function lerEstados(): Promise<EstadoEquipe[]> {
  const { data, error } = await supabase.from('neo_disp_equipe_estado').select('frota, dia, ativa').order('frota').order('dia');
  if (error) throw error;
  return (data ?? []) as EstadoEquipe[];
}

/** Desativa (`ativa` falso) ou reativa a equipe a partir do dia. Devolve quantas marcações foram apagadas. */
export async function definirEquipeAtiva(frota: number, dia: string, ativa: boolean): Promise<number> {
  const { data, error } = await supabase.rpc('neo_disp_equipe_alterar', { p_frota: frota, p_dia: dia, p_ativa: ativa });
  if (error) throw error;
  return Number(data ?? 0);
}

/** Dias marcados como feriado (poucas linhas: um por feriado). */
export async function lerFeriados(): Promise<string[]> {
  const { data, error } = await supabase.from('neo_disp_feriados').select('dia').order('dia');
  // Antes da migration 063 a tabela não existe: a Conferência segue funcionando, só sem feriados.
  if (error) { if (error.code === 'PGRST205' || error.code === '42P01') return []; throw error; }
  return ((data ?? []) as { dia: string }[]).map(l => l.dia);
}

/** Marca ou desmarca o feriado do dia para todas as frotas. Ao marcar, o banco apaga as marcações do dia; devolve quantas. */
export async function definirFeriado(dia: string, feriado: boolean): Promise<number> {
  const { data, error } = await supabase.rpc('neo_disp_feriado_alterar', { p_dia: dia, p_feriado: feriado });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function limpar(dia: string, frota: number): Promise<void> {
  const { error } = await supabase.from('neo_disp_lancamentos').delete().eq('dia', dia).eq('frota', frota);
  if (error) throw error;
}
