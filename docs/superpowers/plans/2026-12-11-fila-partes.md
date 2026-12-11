# Fila por linhas (partes) — plano de implementação

**Spec:** `docs/superpowers/specs/2026-12-11-fila-partes-design.md` (abordagem B aprovada pelo Matheus em 11/12/2026).

**Objetivo:** uma NSIS/NSRI pode ter várias linhas (partes), cada uma com NSMP/NSMC, equipe, supervisor e etapa próprios; o supervisor vem da frota; a planilha "controle de nsmc" importa as abas NSIS e TRAFO.

Execução inline, já concluída, nesta ordem:

1. **Banco** — `supabase/migrations/062_fila_linhas.sql` (local, não aplicada): `neo_nsis_itens.parte`, `neo_nsis_partes`, trigger `neo_supervisor_da_linha`, `neo_vw_nsis` por (servico, parte), `neo_duplicar_linha`, `neo_excluir_nsis(servico, parte)`, `neo_mover_etapa(servico, etapa, parte)`, `neo_importar_historico` com `tipo_serv`/observações/partes. Teste: `scripts/fila-linhas-banco-testar.cjs` (transação desfeita).
2. **Leitura da planilha** — `lerPlanilhaHistorico` lê "MANUTENÇÃO - 211 NSIS" e "MANUTENÇÃO - 211 TRAFO"; célula `a/b` vira duas linhas; APOIO / PAGO NA FATURA entram sem NSMC. Teste: `scripts/fluxo-controle-testar.cjs [arquivo.xlsx]`.
3. **Biblioteca** — `fechamento.ts` (`chaveLinha`, `duplicarLinha`, funções por `parte`), `fechamentoFluxo.ts` (coluna Supervisor no lugar de Localidade), `fechamentoDuplicidade.ts` (repetição por linha).
4. **Telas** — `Fila.tsx` (selo 1/2, Duplicar, Excluir por linha, `?linha=`), `PainelNsis.tsx`, `JanelaFluxo.tsx`, `AcoesAdmin.tsx`, `Importar.tsx`. Teste: `scripts/fila-linhas-ui-testar.cjs`.
5. **Entrega** — aplicar a 062 e publicar o app juntos; depois importar a planilha pela aba Importar.

**Fora do escopo:** fluxo de reprova (aguarda explicação do Matheus); aba TRIPSAVER.
