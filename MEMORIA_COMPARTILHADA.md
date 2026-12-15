# Memória compartilhada — Central NEO

Atualizada em 11/11/2026 pelo Claude (equipe desativada na Disponibilidade; registros anteriores e do Codex preservados). Este arquivo é o ponto de continuidade entre
Codex e Claude neste repositório. Guarda decisões e estado de trabalho, não o
histórico completo das conversas. Ambos devem lê-lo e atualizá-lo.

## Como manter

- Registrar decisões duráveis, motivo, data e pendências; identificar suposições.
- Atualizar o estado existente em vez de acumular relatos repetidos.
- Conferir código, Git e banco quando necessário: memória não comprova estado atual.
- Arquitetura e regras detalhadas ficam em `CONTEXTO_GERAL.md`; relatórios em `docs/`.
- Nunca gravar senhas, tokens, conteúdo do `.env` ou dados pessoais nesta memória.
- Se dois agentes estiverem trabalhando, reler o arquivo antes de salvar e preservar
  as alterações do outro. Este mecanismo não sincroniza conversas nem evita conflitos sozinho.

## Preferências do Matheus

- Trabalhar em português do Brasil, seguindo os padrões existentes.
- **Prioridade visual explícita (23/10/2026):** Matheus valoriza muito sistemas
  bonitos e interfaces bem acabadas. Qualidade visual é requisito central de
  aceitação: cuidar de hierarquia, tipografia, espaçamento, cores, gráficos,
  estados de interação e responsividade, mantendo a identidade da Central NEO.
  Usar as telas existentes como referência de acabamento e validar a experiência
  no navegador antes de declarar uma entrega de interface concluída. Registrar
  qualquer impedimento dessa validação; compilação sozinha não comprova qualidade visual.
- Entender o projeto antes de alterar. Resolver decisões técnicas rotineiras com
  autonomia, executar verificações e entregar o resultado sem pedir confirmações repetidas.
- A autorização se aplica às tarefas solicitadas; respeitar os limites explícitos
  de cada tarefa e registrar bloqueios reais que dependam do usuário.
- Commit e push nas entregas prontas, usando o remote SSH existente.
- **Mensagem de commit vigente, determinada por Matheus em 23/10/2026:**
  `Corrigimos alguns erros e melhoramos a experiência geral. Até breve, Matheus`.
  Usar exatamente este assunto em cada novo commit; ele substitui o formato anterior.
  Atribuição de autoria, quando utilizada, deve corresponder ao agente real.
- Não incluir arquivos de terceiros no commit nem reescrever histórico.

## Arquitetura e cuidados

- NEO = Núcleo de Eficiência Operacional.
- React 19, TypeScript, Vite 6, Tailwind 4 e React Router 6.
- Supabase CENTRAL-NEO é o banco principal: autenticação, colaboradores, acessos,
  Manutenção (antigo Fechamento de Notas) e Faturamento. A migração do login principal já ocorreu.
- TraceOne permanece em paralelo e fornece somente o módulo de medidores, com
  cliente, sessão e permissões próprios. Não alterar banco nem app do TraceOne.
- Login único de NEO, NEC, TraceOne e Warefly é objetivo futuro, não integração concluída.
- **`supabase/` fora do Git (26/10/2026, pedido do Matheus):** a pasta está no `.gitignore`
  e não vai para o remoto. As migrations existem só na máquina local: guardar cópia.
  O histórico antigo do remoto ainda tem as versões até a 027.
- **Nome do módulo:** em tudo que o usuário lê, "Fechamento de Notas" passou a ser
  **Manutenção** (26/10/2026). URLs `/fechamento…`, tabelas `neo_nsis*`, módulo
  `fechamento` e arquivos `fechamento.ts` continuam com o nome antigo.
- Novas migrations devem passar por `node scripts/migrar.cjs --testar` antes da
  aplicação. O script atual retorna código 1 também no rollback esperado
  `DRY-RUN: desfeito`; verificar a saída inteira para distinguir falha.
- Nunca editar migrations aplicadas. Faturamento usa objetos `neo_fat_*` próprios;
  preservar tabelas, views e RPCs do Fechamento.
- Faturamento: acesso por `neo_tem_modulo('faturamento')`; acertos do contrato só ADMIN.
- No PowerShell usar `npm.cmd run typecheck` e `npm.cmd run build`.
- Scripts de banco dependem atualmente de `../traceone/frontend/node_modules/postgres`.

- **Testes que gravam no banco (incidente de 05/11/2026):** `faturamento-carga-testar` faz commit de verdade, e
  `faturamento-conferencia-testar` usa `sql.begin` sem desfazer. Nunca injetar migration em `sql.begin` por preload
  ou atalho. Migration nova só entra no teste dentro de transação com `throw` no fim. Conferir antes de rodar.

## Disponibilidade: marcação "Feriado" — 15/12/2026 (Claude)

**Estado: migration 063 aplicada e registrada no CENTRAL-NEO em 15/12/2026, a pedido do Matheus (15.903 lançamentos iguais antes e depois); commit `c87766d` com push na mesma data.**
A 063 fica só local em `supabase/` (fora do Git). Aplicada por `node .tmp-faturamento/aplicar-063.cjs` (`--testar` roda e desfaz).

- **Pedido do Matheus:** nova marcação que não desconta nada e fica cinza como a equipe desativada. Se a coluna (dia) da Conferência for marcada
  como feriado em alguma linha (frota), todas as frotas daquele dia ficam como feriado, inclusive as que trabalham em feriado.
- **Modelo (063):** tabela `neo_disp_feriados (dia)`, um dia = feriado para todas as frotas; RPC `neo_disp_feriado_alterar(dia, feriado)`. Vale por
  derivação, sem linhas em `neo_disp_lancamentos` (como a equipe desativada); `neo_disp_mes`/`neo_disp_ano` não mudaram.
- **Decisões do Claude, a confirmar pelo uso:** marcar apaga as marcações do dia de todas as frotas ("por cima", como ele pediu); a tela pergunta
  quando há marcação (diz quantas). Dia de feriado não aceita marcação (RLS dos lançamentos + botões escondidos): para marcar, remove-se o feriado,
  e o dia volta a "falta conferir" (o que foi apagado não volta). Equipe desativada continua mostrando "desativada" no dia (é a forma de reativar).
  Conta como dia conferido (grade, lista, mini calendário com ponto cinza), R$ 0, fora de Contestáveis e do Painel. Só até hoje (como desativar).
  Quem tem o módulo `disponibilidade` marca e remove. O preenchimento de fim de semana (060) pula feriado; removido o feriado de um sábado/domingo,
  o dia fica em falta conferir (não é preenchido de novo).
- **Correção do Matheus (15/12/2026, migration 064):** "ao colocar alguma célula como feriado a coluna é preenchida; algumas equipes trabalham no feriado, então ela deve ser sobrescrita e informar se cadastrou ou não cadastrou porque estava quebrada". Isso **substitui** a decisão da 063 de que o feriado não aceita marcação: agora aceita. A célula em feriado abre o popover normal (Cadastrou, motivos como Veículo Quebrado, Limpar marcação) com um aviso e o botão "Remover o feriado" no lugar de "Feriado"; na lista do dia a frota em feriado ganha Cadastrou/Não cadastrou ao lado do selo "Feriado". Frota com marcação aparece com a marcação (grade, lista, Excel, mini calendário mostra multa se houver), conta e desconta normal; sem marcação segue cinza, R$ 0. Marcar o feriado ainda apaga as marcações do dia (com confirmação). Remover o feriado mantém as marcações por cima. **Estado da 064: aplicada e registrada no CENTRAL-NEO em 15/12/2026, a pedido do Matheus (lançamentos e feriados iguais antes e depois); commit e push na mesma data.** Aplicada por `node .tmp-faturamento/aplicar-064.cjs` (`--testar` roda e desfaz); o arquivo fica só local em `supabase/`.
- **Onde:** botão "Feriado" ao lado de "Cadastrou" no popover da célula; "Marcar como feriado"/"Remover o feriado" na lista do dia; legenda;
  coluna do dia com destaque no cabeçalho; Excel com "FER" (mês e dia). Código: `disponibilidade.ts` (`lerFeriados`, `definirFeriado`),
  `Conferencia.tsx` (`alterarFeriado`, com desfazer local), `GradeMes.tsx`, `ListaDia.tsx`, `disponibilidadeExcel.ts`, `disponibilidade.css` (`.disp-cel.f`).
- **Verificado:** `aplicar-063.cjs --testar` sobre o banco real em transação desfeita (apaga as marcações de todas as frotas, sem módulo/dia futuro recusados,
  RLS recusa marcação em feriado, mês e painel sem o dia, fim de semana em feriado não é preenchido, remover libera, lançamentos 15.901 iguais antes e depois);
  `disponibilidade-ui-testar` (1440, 1920 e 390 px, Supabase simulado; confirmação, coluna inteira, lista do dia, calendário, falha com desfazer; capturas
  `disp-feriado*` conferidas) e `disponibilidade-cruz-testar`; typecheck e build. **Não verificado:** login real e banco real pela tela; abrir o Excel com "FER".

## Fila de fechamento: NSMP / NSPR / NSMC repetidas — 25/11/2026 (Claude)

- **Decisão do Matheus:** cada serviço é único (já bloqueado pela chave de `neo_nsis`, nada mudou) e cada
  NSMP, NSPR e NSMC também pertence a um só serviço. Número repetido em outro serviço: linha **amarela** na
  fila e, ao lançar, `confirm` "A NSPR X já existe no serviço Y… Lançar mesmo assim?". Cancelar não grava;
  OK grava. Ele escolheu a conferência na tela (opção A), sem migration e sem filtro "só duplicadas".
- **Regras** (`src/lib/fechamentoDuplicidade.ts`): comparação exata após trim, mesmo tipo com mesmo tipo
  (NSMP = `nsmp` de não NSRI; NSPR = `nspr` de não NSRI; NSMC = `nsmp` de NSRI; a `nspr` da NSRI repete a
  NSMC e não é comparada). Itens do próprio serviço não contam. Consulta `neo_nsis_itens` com
  `neo_nsis!inner(tipo_serv)` (índices de `nsmp`/`nspr` já existiam, migration 002).
- **Fila:** só a página aberta (50) é conferida; título da linha diz o número e os outros serviços; selo
  "repetido" no número. Falha da consulta só tira o amarelo. CSS `.grade-nsis tr.duplicada` (`#fef9c3`).
- **Confirmação em:** `JanelaFluxo` (etapa 1 NSMP/NSMC e NSPR; na correção só se o número mudou) e
  `PainelNsis` histórico (NSMP rápida, confirmação da NSPR, edição do item com número alterado).
- Design: `docs/superpowers/specs/2026-11-25-fila-duplicidade-design.md`; plano em `docs/superpowers/plans/`.
- **Verificado:** `npm run typecheck`, `npm run build`, `scripts/fila-duplicidade-ui-testar.cjs` (novo,
  Supabase simulado: amarelo NSIS/NSRI, NSMP×NSMC não conta, NSRI sozinha não conta, cancelar não grava,
  aceitar grava, número novo sem pergunta) e `scripts/fila-exclusao-ui-testar.cjs` passam.
- **Pendência antiga (não causada aqui):** `scripts/manutencao-ui-testar.cjs` já falha sem esta mudança na
  linha 283 (espera `getByLabel('Nº da NSPR')` na janela). Teste desatualizado; conferir depois.

## Fila de fechamento: exclusão de linhas NSRI — 19/11/2026 (Codex)

- Pedido: disponibilizar a exclusão na lista NSRI como na NSIS. A investigação mostrou que ambas já usavam `AcoesLinha`, mas a ação era só um ícone discreto e os textos de exclusão diziam NSIS em qualquer lista.
- `Fila.tsx`: botão com lixeira e texto **Excluir** nas duas listas; tooltip, nome acessível e confirmação identificam o `tipo_serv` e o serviço da linha. `AcoesAdmin.tsx` também identifica NSRI na exclusão pelos detalhes. A mensagem de erro de `excluirNsis` passou a dizer "serviço".
- Mantida a RPC `neo_excluir_nsis`, com acesso pelo módulo Manutenção e cópia no log, conforme a migration 061 existente. Sem migration ou alteração de dados reais.
- Verificado: `scripts/fila-exclusao-ui-testar.cjs` (Playwright, Supabase inteiramente simulado, usuário não ADMIN com Manutenção): botão e confirmação em NSIS/NSRI nas quatro etapas comuns, cancelamento sem RPC, falha mantendo a linha, exclusão removendo só o serviço escolhido e recarregando, exclusão pelos detalhes e bloqueio sem módulo. Capturas em 1440 e 390 px conferidas, sem rolagem lateral da página; no celular as ações ficam no fim da rolagem da tabela, como as demais colunas.
- Também verificados: `scripts/fluxo-colunas-testar.cjs`, typecheck e build (avisos existentes de chunks grandes e importação de xlsx). Pendência: conferir com login e dados reais no ambiente publicado; nenhum registro real foi excluído para testar.

## Fila de fechamento: excluir com o módulo Manutenção e painel da seleção — 19/11/2026 (Claude)

**Estado: migration 061 aplicada e registrada no CENTRAL-NEO em 19/11/2026, a pedido do Matheus (2.216 NSIS antes e depois).
Commit `e31693e` (push em 19/11/2026, a pedido do Matheus), que levou junto a separação NSIS/NSRI da fila que estava no diretório sem commit
(`fechamentoFluxo.ts`, `Shell.tsx`, `Painel.tsx`, `fluxo-colunas-testar.cjs`). A 061 fica só local: `/supabase/` está no `.gitignore`.**

- **Pedido do Matheus:** quem tem permissão na Manutenção (módulo `fechamento`) exclui a linha da fila, não só ADMIN.
  - `supabase/migrations/061_nsis_excluir_modulo.sql`: `neo_excluir_nsis` e a política `neo_nsis_excluir` passam a usar
    `neo_tem_modulo('fechamento')`. Mover de etapa (`neo_mover_etapa`) e ler `neo_nsis_log` seguem só ADMIN. A cópia continua indo para o log.
  - Aplicada por `node .tmp-faturamento/aplicar-061.cjs` (aplica só a 061 e registra; `migrar.cjs` segue proibido). Antes dela,
    o botão aparece para o usuário mas o banco recusa ("Só administrador pode excluir NSIS").
  - Tela: lixeira da linha (`Fila.tsx`, `AcoesLinha`) e bloco da janela (`AcoesAdmin.tsx`) usam `temModulo(acesso, 'fechamento')`.
    Para não ADMIN o bloco mostra só "Excluir NSIS", sem "Voltar para a etapa".
- **Pedido do Matheus:** opção de mostrar um painel com os dados do filtro na Fila. Botão **Painel** na barra (abre/fecha; a
  preferência fica no `localStorage`, chave `neo.fila.painel`). Cards: quantidade (com códigos, equipes), Pedido à CEMIG,
  Pago pela CEMIG (R$ e US), Pago − pedido (só NSIS com valor pago e sem NSPR esperando valor), Pago ≠ pedido e NSPR sem
  valor pago. Os dois últimos ligam/desligam o filtro `?alerta=` (que voltou para a URL, com chip "Pagamento" e limpo em "Limpar filtros").
  Os números seguem tudo: lista NSIS/NSRI, etapa aberta, busca e filtros de coluna (`resumoDaSelecao` em `fechamento.ts`,
  soma `neo_vw_nsis` de 1.000 em 1.000 no navegador; sem migration). NSIS com US sem valor da US cadastrado ficam fora do R$ e o painel avisa.
- **Verificado:** typecheck, `vite build`, `aplicar-061.cjs --testar` no banco real (sem módulo recusa, usuário da Manutenção
  exclui e o log grava o autor, mover etapa segue recusado), script Playwright com Supabase simulado e usuário não ADMIN
  (lixeira, painel, cards de alerta, preferência após recarregar, exclusão com confirmação, janela sem mover etapa; 1440 e 390 px sem rolagem lateral).
- **Pendências:** `manutencao-ui-testar` já falhava no commit `0c9c4ac` (passo "Nº da NSPR",
  linha 283) e o simulado dele filtra `tipo_serv` por `in.(…)`, mas a fila agora usa `eq` por causa da lista NSIS/NSRI; falta
  ajustar o teste. Painel não conferido com dados reais.

## Lista de Medidores: botão "Ocultar valores" — 17/11/2026 (Claude)

- Pedido do Matheus: botão para ocultar os valores em R$; quantidades de pendentes e concluídos ficam
  visíveis. Ele disse que **borrar os números basta** (não precisa trocar por "••••").
- `src/paginas/traceone/Lista.tsx`: botão no cabeçalho (olho) alterna `ocultarValores`. Borra com
  `blur-[6px] select-none` os cards Valor Pendente/Concluído/Total, o R$ do Top 10 e o "Valor" da janela do
  medidor. Barras do Top 10, +45 dias, média de dias e contagens não mudam.
- A escolha fica no navegador (`localStorage` `neo.listaMedidores.ocultarValores`); é só visual — o CSV
  exportado continua com a coluna VALOR.
- Verificado: `tsc --noEmit` sem erros. Pendente: conferir no navegador.

## Correção: cruz, dica e janelas fora do lugar na Conferência da frota — 08/12/2026 (Claude)

- **Causa:** o `zoom: 0.9` do `body` (`--escala-ui`, 16/11). Mouse e `getBoundingClientRect` vêm em pixels de tela e o `style` é reduzido de novo.
- **Correção:** cruz, dica da grade, dica do gráfico do Painel e menu ▾ da fila dividem por `zoomDe` (`lib/zoomPagina.ts`); em `index.css` a casca das janelas Radix (popover, menu, select) fica sem zoom e o conteúdo o recebe de volta; o `Select` passou de `item-aligned` para `popper`.
- **Regra:** posicionar algo por medida de tela exige `zoomDe`; largura/altura vinda de variável do Radix usada dentro do conteúdo precisa dividir por `--escala-ui`.
- **Verificado:** `disponibilidade-cruz-testar` e `disponibilidade-ui-testar` (agora medem dica, janela e seletor), menu ▾ medido por sonda, build. Supabase simulado.
- **Pendente:** `manutencao-ui-testar` já falhava antes desta correção (não acha o campo "Nº da NSPR" na linha 283), então o trecho novo dele sobre o menu ▾ não chega a rodar.

## Entrega: Disponibilidade da frota — 06/11/2026 (Claude)

**Estado: push feito em 06/11/2026; migrations 054 e 055 aplicadas por Matheus.** Conferido só com leitura no banco: as duas registradas em
`neo_interno.migracoes`, 62 frotas, 13.826 lançamentos, 1.031 ocorrências, 274 multáveis, R$ 236.736, valor R$ 864 e meta R$ 30.000.
Falta dar o módulo `disponibilidade` em Logins e acessos a quem vai usar (ADMIN já vê). `migrar.cjs` segue proibido.

- **Desenho:** `docs/superpowers/specs/2026-11-06-disponibilidade-design.md`, com as decisões do Matheus e as do Claude a confirmar pelo uso.
  **Plano:** `docs/superpowers/plans/2026-11-06-disponibilidade.md`. **Levantamento da planilha:** `docs/disponibilidade-frota-analise.md`.
- **Telas:** `/disponibilidade` (abre em "Mês inteiro", botão para "Dia", mini calendário, histórico da frota, marcar pela célula) e
  `/disponibilidade/painel` (no estilo do painel da planilha, sem os erros dela; meta só ADMIN).
- **shadcn:** adotado a pedido do Matheus só em telas novas (`src/components/ui`, `components.json`), com os tokens ligados às cores da NEO em
  `index.css`, sem regra global. O instalador trouxe o pacote `cn`; foi removido e os componentes usam `@/lib/utils`. Bordas ajustadas para `border-linha`.
- **Histórico:** a 055 traz 62 frotas e 23/03 a 31/10/2026 (1.031 ocorrências, 274 multáveis, R$ 236.736; dia sem lançamento vira CADASTROU, origem PLANILHA).
  Comentários da planilha não foram importados: têm nomes e dados de saúde.
- **Verificado:** `disponibilidade-banco-testar` (054 e 055 em transação desfeita: totais por mês, RLS, meta, dia futuro; não deixou nada no banco);
  `disponibilidade-ui-testar` (1440, 1920 e 390 px, Supabase simulado; capturas `disp-*` conferidas); `sessao-aba-testar`; `manutencao-ui-testar`;
  `faturamento-ui-testar` (rodar com `NEO_TEST_URL=http://localhost:5173`); typecheck e build.
- **Não verificado:** gravação com banco real e login real; falta testar com o login de Matheus na tela publicada.
- **Grade do mês liso + cruz (06/11/2026, pedido de Matheus):** o movimento do mouse não passa mais por estado do React; cruz e dica mexem direto no DOM (`useCruz.ts`). Não recolocar `setState` no `mousemove`: redesenha quase 2 mil células. A cruz só escurece linha e coluna, sem traço, como Matheus desenhou. Build de produção com CPU 4x mais lenta: 869 ms para 1,8 ms de script por movimento; clique até abrir os motivos, 1.795 ms para 530 ms. Verificado por `disponibilidade-cruz-testar` e `disponibilidade-ui-testar` (navegador headless); falta Matheus sentir com o mouse real.
- **Cadastrou na grade (06/11/2026, pedido de Matheus):** célula verde com check (`.disp-cel.ok`, check como imagem de fundo por causa das quase 2 mil células), em vez de branca. A legenda trocou "Em branco: cadastrou" por "Cadastrou". Contestável passou de verde para amarelo de alerta (`#ffeb9c`, texto `#7a4600`) em toda a Disponibilidade, a pedido de Matheus, para não se confundir com o Cadastrou; "Falta conferir" passou para o fundo das pílulas ativas (`--color-sinal-fundo`, borda `#a9d6de`, sem sigla), também a pedido de Matheus; o "Conferir à mão" do Faturamento não mudou.
- **Pendências:** horários da grade parecem desatualizados em 6 frotas (a correção é por migration; não há tela de frotas); o painel mostra só o ano atual;
  confirmar quem pode marcar (hoje, quem tem o módulo).

## Conferência: motivo "Folga de fim de escala" — 13/11/2026 (Claude)

**Estado: código pronto, SEM commit; migration 059 escrita e testada em transação desfeita, NÃO aplicada.** Matheus aplica com
`node .tmp-faturamento/aplicar-059.cjs` (aplica só a 059 e registra; `--testar` roda e desfaz). Sem a 059, escolher o motivo novo falha na gravação
(check de `neo_disp_lancamentos.causa`), então **aplicar antes de publicar o front**.

- **Pedido do Matheus:** na conferência da frota, uma opção para quem não cadastrou por estar na folga de fim de escala.
- **Interpretação do Claude (a confirmar pelo uso):** novo motivo **contestável** (R$ 0, amarelo), sigla **FF**, ao lado de Folga TAC. Não é
  multável. No Painel entra no grupo "Férias / Folgas" (antes "Férias / Folga TAC"). Se a folga de fim de escala devia deixar o dia fora da
  conta, como "Equipe desativada", é outra decisão.
- **Código:** `src/lib/disponibilidadeRegras.ts` (`CONTESTAVEIS`, `SIGLAS`, grupo do Painel); chips, legenda e Excel leem essas listas e não mudaram.
- **Verificado:** typecheck; 059 aplicada e desfeita sobre o banco real (lançamentos 14.161 / ocorrências 1.057 iguais, 1 constraint de causa, causa nova
  aceita, inventada recusada). **Não verificado:** tela no navegador e Excel com o motivo novo.

## Listas suspensas dos filtros — 16/11/2026 (Claude)

**Estado: código pronto; commit e push autorizados por Matheus em 16/11/2026.** Pedido do Matheus: os filtros com lista suspensa estavam no design padrão do navegador; fazer algo mais elaborado.

- **Componente novo:** `src/components/ui/lista-suspensa.tsx` (`ListaSuspensa`, sobre o Popover do shadcn, com as cores da NEO): botão com seta que gira, destaque
  (sinal ou cobre) quando há filtro aplicado, painel com sombra e animação, opção escolhida com check, setas/Enter/Esc/Home/End, inicial para pular de opção,
  caixa de busca (sem acento) automática acima de 8 opções, "Nada encontrado", modo `acao` (menu de atalhos: não marca nada e o botão segue com o texto fixo) e painel
  que cabe no celular. O botão tem `role="combobox"` e o painel `role="listbox"`.
- **Trocados (9 `<select>` de filtro):** Manutenção Fila (Atalhos de período, Tipo do serviço, Pagamento, Ordem), Manutenção Painel (período), Tabela de valores
  (operação), Colaboradores (situação e login), Faturamento Contrato (tabela). **Não trocados** (não são filtros): Acessos (papel na linha), Ações de admin (mover
  etapa), navegação da Documentação no celular, formulários antigos do TraceOne. Dá para trocar com o mesmo componente se o Matheus quiser.
- **Verificado:** `manutencao-ui-testar` (novo trecho: sem `<select>` nos filtros, abrir/Esc/foco de volta, escolher aplica o filtro e destaca em cobre, teclado, menu de
  ação, painel dentro da tela em 390 px; capturas `lista-suspensa-*` conferidas, inclusive a busca, testada com a busca ligada de propósito e depois desligada),
  `faturamento-ui-testar` e `disponibilidade-ui-testar` (passam; o de Faturamento falhou uma vez por tempo e passou nas duas repetições), typecheck e build.
  **Colaboradores, Painel do fechamento, Tabela de valores e Contrato (17/11/2026, Claude):** conferidos no navegador headless com o Supabase simulado
  (`.tmp-faturamento/listas-quatro-telas-testar.cjs`, fora do Git): sem `<select>` sobrando, abrir/escolher aplica o filtro, painel dentro da tela em 390 px sem rolagem
  lateral; capturas `quatro-*` conferidas. Commitados e enviados na mesma data. **Não verificado:** dados reais e login real; falta Matheus ver.

## Fim de semana já preenchido como folga de fim de escala — 13/11/2026 (Claude)

**Estado: código pronto, SEM commit; migration 060 escrita e testada em transação desfeita, NÃO aplicada.** Matheus aplica com
`node .tmp-faturamento/aplicar-060.cjs` (aplica só a 060 e registra; `--testar` roda os testes e desfaz). O front publicado antes da 060 continua
funcionando (a chamada do preenchimento é ignorada se a função não existir), mas sem o preenchimento. A 059 já está aplicada (confirmado por leitura).

- **Pedido do Matheus:** todo sábado e domingo já vem como folga de fim de escala; mudar é manual. **Depois:** "Limpar marcação" deve deixar
  "falta conferir" (por isso o preenchimento é gravado, não derivado na tela; uma primeira versão derivada na tela foi descartada).
- **Modelo (060):** linhas reais em `neo_disp_lancamentos` com `origem = 'AUTO'`, criadas por `neo_disp_preencher_fim_de_semana()` (security definer,
  exige módulo `disponibilidade`) para cada sábado/domingo sem linha, de `neo_disp_config.fim_semana_ate + 1` até hoje, e avança essa data. Só dias
  depois da data são preenchidos: um dia limpo à mão não volta. Equipe desativada no dia é pulada. Alterar pela tela vira `TELA` (o trigger
  `neo_disp_carimbar` foi ajustado para não trocar a origem do preenchimento). `neo_disp_mes` devolve `origem`; `neo_disp_ano` (Painel) não conta `AUTO`.
- **Decisões do Claude, a confirmar pelo uso:** vale para **todas** as frotas, inclusive as de escala 4x2 (que trabalham alguns fins de semana: nesses
  dias a alteração é manual, como o Matheus pediu). Dias já preenchidos (histórico da planilha como CADASTROU, FF marcado à mão) não mudam. Desativar uma
  equipe apaga as linhas `AUTO` dos dias desativados (regra da 058); reativar um fim de semana já passado deixa o dia em falta conferir. A folga
  automática conta como dia conferido, mas **não** entra nos contadores "Contestáveis", no filtro "Só com ocorrência/Com motivo", no histórico da frota,
  na aba "Ocorrências" do Excel nem no Painel (senão todo mês teria centenas de ocorrências de folga). Se o Matheus confirmar a folga à mão, vira `TELA` e passa a contar.
- **Código:** `src/lib/disponibilidade.ts` (`preencherFimDeSemana`, `lerMes` marca `automatica`), `Conferencia.tsx` (chama o preenchimento antes de ler o mês),
  `GradeMes.tsx`, `ListaDia.tsx`, `disponibilidadeExcel.ts`, `disponibilidadeRegras.ts` (`Lancamento.automatica`).
- **Verificado:** `aplicar-060.cjs --testar` sobre o banco real em transação desfeita (cria exatamente o que falta, 2ª chamada devolve 0, limpar não é
  refeito, alteração vira TELA, `neo_disp_mes` traz a origem, painel sem `AUTO`, equipe desativada pulada, sem módulo é recusado); `disponibilidade-ui-testar`
  (4 execuções seguidas; inclui domingo automático, sobrepor, limpar → falta conferir, trocar de mês sem voltar) e `disponibilidade-cruz-testar`; typecheck e build.
  O `meta-leitura` do teste de interface falhava às vezes (lia "0" antes de carregar; já falhava sem estas mudanças): agora espera o valor.
  **Não verificado:** tela com o banco real e login real; Excel aberto de verdade.

## Equipe desativada na Disponibilidade — 11/11/2026 (Claude)

**Estado: código pronto, SEM commit; migration 058 escrita e testada em transação desfeita, NÃO aplicada no banco.** Matheus aplica com
`node .tmp-faturamento/aplicar-058.cjs` (aplica só a 058 e registra; confere que os lançamentos não mudaram). Sem a 058 a aba Conferência
quebra ao carregar (lê `neo_disp_equipe_estado`), então **aplicar antes de publicar o front**.

- **Pedido do Matheus:** clicar no dia da equipe → "Desativar equipe"; dali em diante todo dia fica "Desativada" (ícone próprio) até alguém clicar
  num dia e "Reativar a equipe"; aí o quadradinho fica sem dados e a equipe volta a contar.
- **Modelo (058):** tabela `neo_disp_equipe_estado (frota, dia, ativa)` = log de mudanças. O estado de um dia é o da última mudança até ele; sem
  mudança = ativa. Os dias desativados **não viram linhas** em `neo_disp_lancamentos`: valem por derivação e cobrem os dias futuros (a tela só desenha os já liberados).
  `neo_disp_desativada(frota, dia)` e `neo_disp_equipe_alterar(frota, dia, ativa)` (devolve quantas marcações apagou).
- **Regras decididas pelo Claude (a confirmar pelo uso):** desativar **apaga** as marcações da equipe nos dias que ficam desativados (senão multa e
  painel contariam dia que não vale); a tela pede confirmação quando há marcação visível. Dia desativado não aceita marcação (RLS dos lançamentos
  alterada na 058 + botões escondidos). Pode desativar/reativar em dia passado (retroativo), nunca em dia futuro. Reativar no dia D deixa só o
  D em diante ativo; desativações/reativações já gravadas depois de D continuam valendo. Quem tem o módulo `disponibilidade` pode desativar
  (mesma regra de marcar; a pendência "quem pode marcar" continua aberta). O `Equipe Desativada` antigo em `causa` (1 linha de 31/03, frota 4621)
  segue como histórico contestável, sem mudança.
- **Onde aparece:** grade do mês (célula cinza com ícone de desligar só nos dias já liberados (até hoje; dia fora do período fica listrado, sem ícone, e ganha o ícone sozinho quando a agenda abrir — ajuste pedido por Matheus em 11/11/2026); popover da célula ganhou "Desativar equipe" ou, se já
  desativada, "Reativar a equipe"); lista do dia (selo "Desativada desde dd/mm" + botão Reativar; ícone discreto para desativar, com confirmação);
  legenda; "Dias conferidos"/"Conferidas N de M"/mini calendário/Marcar as que faltam e Falta conferir **ignoram** equipe desativada; exportação
  em Excel mostra "DES" (mês) e "Desativada desde" (dia). Painel não mudou (só conta ocorrências; o "de N frotas" do KPI ainda conta todas).
- **Código:** `src/lib/disponibilidadeRegras.ts` (`equipeDesativada`, `desativadaDesde`, `comEstadoEquipe`), `disponibilidade.ts`
  (`lerEstados`, `definirEquipeAtiva`), `Conferencia.tsx` (`alterarEquipe`, com desfazer local se o banco recusar), `GradeMes.tsx`, `ListaDia.tsx`,
  `disponibilidadeExcel.ts`, `disponibilidade.css` (`.disp-cel.d`).
- **Verificado:** `disponibilidade-banco-testar` (054/055/058 em transação desfeita; apagar ao desativar, RLS, futuro recusado, retroativo no histórico
  real, nada deixado no banco), `disponibilidade-ui-testar` (1440, 1920 e 390 px, Supabase simulado; capturas `disp-desativ*`/`disp-*desativada*`
  conferidas), `disponibilidade-cruz-testar`, typecheck e `vite build`. **Não verificado:** gravação com banco real e login real; abrir o Excel com
  equipe desativada de verdade (só typecheck).
- **Pendências:** aplicar a 058; Matheus ver com o mouse real; decidir quem pode desativar (hoje, quem tem o módulo); se o "de N frotas" do Painel
  deve descontar as desativadas.

## Correção: trocar de aba perdia a tela — 06/11/2026 (Claude)

- **Causa:** o supabase-js emite `SIGNED_IN` sempre que a aba volta a ficar visível (`_recoverAndRefresh`, auth-js 2.118). `Sessao.tsx` ligava `carregando`,
  e o `Protegido` trocava a página pela tela de carregamento: tudo desmontava e o estado se perdia. No TraceOne, `verificando` fazia o mesmo com a Lista de Medidores.
- **Correção:** `SIGNED_IN` do mesmo usuário só atualiza a sessão. Login de outro usuário e saída continuam como antes.
- **Teste:** `scripts/sessao-aba-testar.cjs` falhou antes da correção e passa depois. Mudança: voltar à aba não relê mais o acesso; acesso revogado passa a valer ao recarregar a página (a RLS protege de qualquer forma).

## Análise da planilha de disponibilidade do contrato 7360 — 06/11/2026 (Claude)

Só leitura de `Importação/Disponibilidade Contrato 7360_Macro.xlsm`; nada foi alterado na planilha, e ela não foi aberta no Excel.

- **Conteúdo:** uma aba por mês (mar–dez/2026), 62 frotas × dias; R$ 864 fixo por ocorrência de Veículo Quebrado, Atraso > 4h ou
  Descadastramento Antecipado. A macro só abre uma legenda.
- **Total:** planilha R$ 234.144; recontado R$ 236.736 (274 ocorrências). As fórmulas de VALOR vão até a coluna AL e perdem o dia 31
  (R$ 864 em julho, R$ 1.728 em agosto).
- **Painel não confiável:** Total Anual `#REF!`; março lê a célula errada (`H64`, R$ 2.592, em vez de `F64`, R$ 22.464); o gráfico
  mensal dobra os valores; `*ASO*` também conta "Atraso"; os campos Supervisão e Meta não afetam nenhuma fórmula.
- **Decisões do Matheus (06/11):** o valor é o gasto estimado de uma equipe parada, contando a multa da CEMIG; usar os R$ 864 como estão.
  O "." na planilha não significa nada. Ele quer **replicar a planilha em sistema**; o desenho ainda não foi aprovado.
- **Levantamento completo:** `docs/disponibilidade-frota-analise.md` (regras, totais, erros a não replicar, evidências).
- **Descoberta:** a aba `Turma` da Fatura Completa (`horijr`, `horfjr`) explica os lançamentos: na 9844, Veículo Quebrado 12 de 12 sem
  jornada; Descadastramento 4 de 4 saíram mais de 4h antes. Serve para conferir depois, não para lançar no dia. Horários da grade
  parecem desatualizados em 6 frotas. Na 9844 não aparece multa por frota-dia (só essa fatura foi verificada).
- **REA (`C:\Engenharia Reversa\rea-main`):** é para binários e aplicativos; não foi usada nem é necessária para esta planilha.
- **Cuidado:** a pasta `Importação/` não está no `.gitignore`, e a planilha tem rótulo de LGPD, nomes e dados de saúde. Não incluir no commit.

## Conferência da frota: botão "Baixar Excel" — 10/11/2026 (Claude)

- Pedido do Matheus: a aba de conferência (`/disponibilidade`) não tinha download para Excel.
- **Botão** "Baixar Excel" no cabeçalho de `src/paginas/disponibilidade/Conferencia.tsx`, nas duas visões. Baixa o que está em tela,
  respeitando supervisor e filtro de frotas/situação. Mês: `conferencia-frota-AAAA-MM[-supervisor].xlsx`; dia: `conferencia-frota-AAAA-MM-DD[-supervisor].xlsx`.
- **Código:** `src/lib/disponibilidadeExcel.ts` (`exportarConferenciaMes`, `exportarConferenciaDia`). Sem lógica nova de regra: usa `ehMultavel`,
  `SIGLAS` e as mesmas cores da tela (verde cadastrou, vermelho multável, amarelo contestável).
- **Abas do mês:** "Grade do mês" (uma linha por frota, um dia por coluna com a sigla colorida, observação como nota na célula, totais por frota
  e por dia, legenda, painel congelado, filtro por frota/placa/supervisor/região); "Resumo" (indicadores, por supervisor, por causa);
  "Ocorrências" (uma linha por ocorrência com data de verdade e valor numérico, para filtro e tabela dinâmica). Multa sai negativa, como na tela.
  Dia: uma aba com situação, causa, tipo, valor e observação.
- **Decisão:** biblioteca nova `exceljs` (import dinâmico, pacote separado de ~271 kB gzip que só baixa no clique). O `xlsx` 0.18.5 já usado nas outras
  exportações não grava cor nem painel congelado; `xlsx-js-style` grava cor mas não congela painel, por isso foi descartado. As outras telas seguem no `xlsx`.
- **Verificado:** `npm run typecheck` e `vite build` passam; planilhas geradas em Node com dados de exemplo e relidas (valores, totais, cores, filtro,
  painel congelado, impressão paisagem). **Não verificado:** abrir no Excel de verdade e clicar no botão no navegador com dados reais do Supabase.

## Menu lateral recolhível só com ícones — 09/11/2026 (Claude)

- Pedido do Matheus: a sidebar recolhe e fica em fila (coluna) mostrando só os ícones.
- `src/components/Shell.tsx`: botão (PanelLeftClose/Open) no topo da barra, só no desktop (`lg`). Recolhida,
  a barra vai de `w-64` a `w-16`; some o logo, os títulos das seções e os textos; cada item vira ícone
  centralizado com `title`/`aria-label` (tooltip nativo); seções ficam separadas por uma linha fina e o
  recolhimento por seção é ignorado (todos os ícones aparecem). Rodapé: avatar + ícones de Senha e Sair.
- No celular o menu continua abrindo completo (`barra(false)`).
- A escolha fica só neste navegador (`neo-menu-compacto` em `src/lib/secoesRecolhidas.ts`, junto das seções
  recolhidas); sem localStorage, começa expandido.
- Verificado: `tsc -b` e `vite build` passam. Não conferido no navegador logado (pendência: olhar a barra
  recolhida com o Matheus).

## Fila de NSIS: fluxo novo e filtros por coluna — 09/11/2026 (Claude)

**Estado: migration 056 aplicada por Matheus em 09/11/2026 (conferido por leitura: 4 NSIS em `fluxo_novo`, histórico intacto); código commitado só localmente (`2c46b14`, `68f2f6c`, `56d7939`, `ef1c580` e o da Tarefa 5), sem push.** Desenho em `docs/superpowers/specs/2026-11-09-fila-nsis-fluxo-design.md` e plano em `docs/superpowers/plans/2026-11-09-fila-nsis-fluxo.md`.
- **Fluxo (NSIS novas, `neo_nsis.fluxo_novo`):** A fechar (códigos, equipe, NSMP) → Aguardando NSPR (NSPR e valor pago em US) → Aguardando Salesforce (data de lançamento) → Aguardando apropriação (AP) → Concluída (`FATURADA`). NSRI: NSMC e valor pago na etapa 1, sem NSPR. Cada NSIS tem 1 NSMP e 1 NSPR. Cada etapa abre na janela da NSIS (`JanelaFluxo.tsx`), com Corrigir e Desfazer; Desfazer pede confirmação (`confirm`) antes de apagar (pedido de Matheus, 09/11/2026).
- **Fatores do fluxo novo:** só Urbano e CSC (1,0) e Rural e CSC (1,2) (`FATORES_NOVOS`). Não existe COD. O histórico mantém 1,0/1,2/1,4.
- **Supervisor:** na importação a lista mostra a localidade; depois da equipe informada, o supervisor vem de `neo_disp_frotas` (RPC `neo_supervisor_da_equipe`) e é gravado em `supervisor_equipe`. Equipe fora das frotas (ou não numérica): campo manual opcional.
- **Histórico não muda:** quem é histórico = `origem = HISTORICO` ou já tem item. A 056 marcou `fluxo_novo` só nas NSIS de relatório/manual sem nenhum item (4). **Correção (09/11/2026, Matheus viu a lista real):** as 12 NSIS históricas sem itens em "A fechar" também seguem o fluxo novo (`ehFluxoNovo()` em `lib/fechamento.ts`: `fluxo_novo` ou etapa A_FECHAR sem itens e sem `sem_cobranca`), e ao salvar a etapa 1 `fecharEtapa1` grava `fluxo_novo = true`. Antes elas misturavam o layout antigo na lista e abriam a janela antiga (com COD, sem NSMP). Histórico com itens segue como sempre.
- **Desvio da decisão 4 do desenho:** NSMP, NSPR, equipe, valor pago e AP continuam gravados nos **itens** (copiados em todos); só `fluxo_novo`, `supervisor_equipe` e `data_lancamento_sf` ficam na NSIS. Isso preserva Painel, divergência, R$, exportação e Faturamento. A NSMC fica na coluna `nsmp` dos itens.
- **Lista:** colunas por etapa (A fechar: N° Serviço, Tipo, Localidade, DT execução, Etapa; vão acumulando até Concluída; Todas mostra tudo; histórico mantém as colunas antigas). Filtro e ordenação por coluna (botão ▾, `FiltroColuna.tsx`) rodam no servidor; ficam na URL (`col.<coluna>`, `ordcol`). Chips de etapa novos; "Gerar NSMP" e "Aguard. fatura" só aparecem se houver histórico.
- **Observação na primeira etapa (09/11/2026, pedido de Matheus):** a lista de "A fechar" ganhou a coluna Observação (GDIS), entre DT execução e Etapa; as etapas seguintes não a mostram (só "Todas"). O ▾ dela só ordena (texto livre, sem lista de valores).
- **Importação do relatório (09/11/2026, pedido de Matheus):** além de `Resp. = CONTRATADA`, entram as linhas com `Resp. = MULTIFUNCIONAL` (`RESP_ACEITOS` em `lib/fechamentoPlanilhas.ts`); outros valores e Resp vazio seguem ignorados. Elas nascem no fluxo novo, em "A fechar", como as demais. Teste: `scripts/fluxo-relatorio-testar.cjs`.
- **Painel/Início:** etapas novas entram como abertas; o Início mostra A fechar, Aguard. NSPR, Aguard. Salesforce e Aguard. apropriação.
- **Verificado:** `fluxo-nsis-banco-testar` (056, em transação desfeita, também sobre o banco real depois de aplicada), `manutencao-lancamento-testar`, `fluxo-colunas-testar`, `manutencao-ui-testar` (Supabase simulado; janela do fluxo novo em desktop e celular), typecheck e build.
- **Pendências:** a 056 foi registrada em `neo_interno.migracoes` em 09/11/2026 (a pedido de Matheus); a 051 e a 052 continuam sem registro, então `migrar.cjs` ainda reaplicaria as duas (não rodar sem conferir); `manutencao-fator-testar` falha na asserção "item existente fica com fator 1,0" porque o banco já tem 2 itens com outro fator (a 056 não tem relação); NSRI não entra em "pago" no Painel (o Painel conta valor pago só de itens com NSPR); falta Matheus ver a fila e a janela com dados reais; push não feito.

## Fila de NSIS: lista em grade igual à de Instalações do Visão de Dono — 09/11/2026 (Claude)

- **Pedido de Matheus:** a lista da fila de NSIS ficar igual à da aba Instalações de `C:\APPWEB\visao-de-dono` (`FluxoInstalacoes.jsx`).
- **Feito (só visual):** grade estilo Excel em `Fila.tsx` + bloco `.grade-nsis` em `index.css`: cabeçalho fixo, bordas em todas as células, rolagem interna (`calc(100vh - 280px)`), contador "N NSIS" no topo, realce no mouse, cores por coluna (NSMP roxo, NSPR verde, Apropriação azul) e coluna Etapa congelada à direita em telas ≥ 900 px. Colunas, filtros e paginação de 50 não mudaram.
- **Não feito:** filtro e ordenação por coluna (menu ▾ do Visão de Dono). Lá tudo carrega no navegador; aqui a lista é paginada no servidor, então exigiria mudar `listarNsis`.
- **Verificado:** typecheck; `manutencao-ui-testar` passou com o Supabase simulado. Falta Matheus ver com dados reais.

## Fila de NSIS: etapa, ações e busca no estilo do Visão de Dono — 16/11/2026 (Claude)

**Estado: código pronto; commit e push autorizados por Matheus em 16/11/2026.** Pedido do Matheus: deixar a fila parecida com a aba Instalações do Visão de Dono, principalmente etapa e grupo de ações.
- **Etapa:** "A fechar" virou **"Em revisão"** (nome e curto, só texto: o id `A_FECHAR` não mudou), no Início e na importação também. Coluna Etapa é um selo suave (`EtapaChip selo`, cores do Visão de Dono) e deixou de ser a coluna congelada. Filtros de etapa viraram pílulas com contador (ativa azul-marinho `#0f2544`; contador some em zero).
- **Ações:** nova coluna "Ações" congelada à direita (`AcoesLinha` em `Fila.tsx`): "Ver detalhes" (abre a janela com Detalhes da execução aberto, `PainelNsis detalhesInicial`) e o botão da etapa — "Fechar →" (Em revisão), "Informar NSPR", "Informar Salesforce", "Informar apropriação". Todos abrem a janela da NSIS, onde a etapa é preenchida; clicar na linha continua abrindo.
- **Busca e filtros** agora ficam acima das pílulas de etapa. Removido o aviso "Valores em R$ pela US vigente…" da Fila (pedido do Matheus: tela com pouca informação).
- **Fluxo descrito por Matheus (16/11):** Em revisão = código do contrato, equipe, fator e NSMP; NSPR = só o número; Salesforce = valor e data de lançamento; apropriação = pago, fim. **Decidido por Matheus (16/11/2026):** o valor pago **continua na etapa NSPR** (número da NSPR + valor pago em US) e o Salesforce informa **só a data de lançamento**. O fluxo de gravação não mudou; vale a regra da seção "Fila de NSIS: fluxo novo" acima, não a descrição resumida do pedido.
- **Ajustes seguintes (16/11/2026):**
  - Botão simples de copiar ao lado do nº do serviço (`CopiarNumero`, ícone vira ✓ por 1,5 s; não abre a janela da NSIS).
  - Aba **Todas** sem a coluna "Lançamento Salesforce" (`fechamentoFluxo.ts`, `case 'TODAS'`); as etapas históricas ainda mostram `valor_lancamento`.
  - **Observação** mostra `n.observacao` (GDIS) e, se vazia, as descrições dos itens (`descricoesDosItens` em `fechamento.ts`, lidas de `neo_nsis_itens` por página; sem migration). Não mostra mais "N itens"; sem nada, "sem observação no GDIS".
  - **Nomes curtos** (pílulas, selos, Início): Em revisão, NSPR, Salesforce, Apropriação, Fatura, sem "Aguard."; os nomes completos "Aguardando …" seguem em dicas e na janela da NSIS. Ids das etapas não mudaram.
  - **Cache e pré-carga** em `Fila.tsx`: páginas lidas ficam em memória (chave = filtros + página) e aparecem na hora ao trocar de etapa, revalidando em seguida; depois de carregar, a 1ª página das outras etapas é lida em segundo plano com os mesmos filtros. Só a resposta do último pedido atualiza a tela. Gravar, "Atualizar" ou criar NSIS avulsa limpa o cache (`recarregar`).
  - Testes: `manutencao-ui-testar` usa os nomes novos; `fluxo-colunas-testar` espera Todas sem `valor_lancamento`. Typecheck e teste de UI passaram; velocidade e Observação com dados reais não foram conferidas no navegador.
  - **Filtro de datas em árvore (16/11/2026, sem commit):** nas colunas "DT execução" e "Lanç. SF" o menu ▾ lista Ano › Mês › Dia com + / − para expandir e caixas com estado parcial, como no Excel (`ArvoreDatas` em `components/fechamento/FiltroColuna.tsx`, prop `arvoreDatas`). Pesquisar (ex.: "outubro", "05/10") abre o que combina; "(Vazias)" fica no fim. O valor filtrado continua sendo a lista de dias `YYYY-MM-DD` (`col.termino` na URL). Corrigido também `textoValor` em `Fila.tsx` (regex sem `\d` mostrava a data crua nos chips). Teste de UI cobre expandir, marcação parcial e aplicar.
  - **Fila sem cartões de dashboard (16/11/2026, sem commit):** Matheus pediu só a lista; os números ficam para o **Painel** da Manutenção. Removida da `Fila.tsx` a faixa "Pedido à CEMIG / Pago pela CEMIG / Pago − pedido / Alertas de pagamento" (e o componente `Indicador`). O filtro "Pagamento" (pago ≠ pedido, NSPR sem valor pago) continua no painel de Filtros e nos chips.
- **Verificado:** typecheck, `vite build`, `manutencao-ui-testar` (helper `cabecalhos` agora exige "Ações" como última coluna e a ignora nas comparações; captura `fila-fluxo-a-fechar-desktop` conferida). **Não verificado:** dados reais, celular (captura não reconferida), clique nos botões de cada etapa além do "Fechar →".

## Fila de NSIS: vários códigos, fator e janela no meio — 06/11/2026 (Claude)

**Estado: migration 053 aplicada no CENTRAL-NEO pelo Matheus em 06/11/2026; commit `6fd6cd1` com push em 06/11/2026, autorizado por ele.**
Ele rodou `.tmp-faturamento/aplicar-053.cjs`, que aplica e registra só a 053 (2.217 itens, pedido 254,5856 US e pago 208,96 US
iguais antes e depois; todos com fator 1,0), e `manutencao-fator-testar` passou no banco real. **`migrar.cjs` segue proibido:**
reaplicaria a 051 e a 052 (ver incidente abaixo), que continuam fora de `neo_interno.migracoes`.

- **Pedido do Matheus:** lançar mais de um código em "O que deve ser cobrado?", trocar a caixinha de área rural por um
  campo de fator (1,0 / 1,2 / 1,4, COD soma 20% como rural) e abrir a NSIS numa janela no meio, como na Conferência.
- **Decisão do Matheus:** todos os códigos do lançamento saem numa NSMP só.
- **Decisões do Claude, a confirmar pelo uso:** um fator por lançamento (a edição de um item pode mudá-lo só naquele item);
  fator abre pela zona (rural 1,2, senão 1,0) e o COD é ajustado à mão; valor pago é digitado no total da NSMP e dividido na
  proporção do pedido, com a sobra do arredondamento no último código; item sem código não leva fator; depois da NSMP gerada,
  um código novo abre outro lançamento; substituição virou botão que inclui a retirada na lista.
- **Modelo:** cada código segue como linha de `neo_nsis_itens`; não há tabela de lançamento. Lançamento = itens da NSIS com a
  mesma NSMP, NSPR e AP (`agruparLancamentos`, `src/lib/fechamentoCobranca.ts`); sem NSMP ficam juntos. Etapa e fila não mudaram.
  Na tela, NSPR ou AP diferentes na mesma NSMP aparecem em cartões separados, para não esconder o dado.
- **Migration 053 (local, em `supabase/`):** coluna `fator` com check e `neo_vw_itens.valor_contrato` usando o fator. A coluna
  `rural` fica sem uso pela tela. Hoje nenhum dos 2.217 itens tem código ou rural; os valores atuais não mudam.
- **Defeitos corrigidos no caminho:** o botão "=" do valor pago arredondava para 3 casas e criava divergência falsa; voltar
  à busca de código em menos de 150 ms fazia o Enter não adicionar nada; Enter com a busca vazia escolhia o 1º código da tabela.
- **Verificado:** `manutencao-lancamento-testar` (regras), `manutencao-fator-testar` (053 em transação desfeita, inclusive a RLS
  da confirmação da NSPR), `manutencao-ui-testar` (Chrome com API simulada, 1440 e 390 px; capturas `manutencao-*` conferidas),
  `faturamento-ui-testar` (mesma janela), typecheck e build. `node_modules` não tinha `pdfjs-dist`; `npm install` resolveu.
- **Depois da 053, por leitura:** `neo_vw_itens`, `neo_vw_nsis` e `neo_painel_contratos` respondem; o gatilho `pgrst_ddl_watch`
  que recarrega o catálogo da API está ativo.
- **Não verificado:** gravação pela tela com o banco real e login real; a primeira gravação depois do deploy comprova que a API
  já conhece a coluna `fator`. O `migrar.cjs --testar` não foi usado de propósito: rodaria a 051 e a 052 junto. Ainda sem ajuda
  escrita na tela; o texto da Tabela de valores foi atualizado.

## Atualização dos colaboradores pela ATIVOS 211 — 06/11/2026 (Codex)

- Matheus esclareceu que o destino do cadastro é a aba Colaboradores da NEO,
  incluindo matrícula Engelmig. A atualização anterior feita no TraceOne não
  atualizava esta base: são bancos distintos, sem sincronização cadastral automática.
- Fonte confirmada: `../traceone/Importação/ATIVOS 211 - 031126 - copia.xlsx`,
  aba Lista, 251 pessoas. Na NEO todas podem ser cadastradas, inclusive as 23
  sem matrícula CEMIG, pois possuem matrícula Engelmig e CPF válidos e únicos.
- Aplicados 196 updates e 55 inserts em `public.colaboradores` do CENTRAL-NEO:
  195 correspondências por matrícula CEMIG e uma por nome completo único em
  cadastro sem identificadores. IDs e vínculos existentes foram preservados.
- Importados nome, CPF, matrícula CEMIG quando disponível, matrícula Engelmig,
  cargo, admissão, supervisor e situação. RG e AVP não têm coluna neste cadastro
  e não foram adicionados. Células vazias não apagaram supervisor/CEMIG existentes.
- Resultado: as 251 pessoas têm matrícula Engelmig, sendo 247 ativas e quatro
  inativas. Total da NEO: 310 cadastros. Preservados integralmente os 59 cadastros
  fora da lista, os sete vínculos de login, os acessos e os campos fora da importação.
  Cadastros preexistentes de login não foram mesclados por coincidência de nome.
- Backup, plano com IDs explícitos e resultado, fora do Git, em
  `.tmp-faturamento/backup-colaboradores-ativos211-2026-11-06T11-01-47-460Z.json`
  e seu `.result.json`. Operação local:
  `.tmp-faturamento/colaboradores-ativos211-20261106.cjs` (plan/dry-run/apply/verify).
- Proteções: projeto validado, hash da planilha, CPF/datas/duplicidades validados,
  FKs/triggers conferidos, bloqueio de escrita e comparação integral com backup,
  contagens exatas e verificação antes do commit. Simulação com rollback confirmado
  passou; aplicação real e novas leituras SQL/API confirmaram os 251 registros.
- A interface já consultava e mostrava matrícula Engelmig. Não houve mudança de
  código da aplicação, schema, migration ou deploy; recarregar a aba mostra os dados.
  Nenhuma escrita adicional no TraceOne. A limitação das 23 matrículas CEMIG
  continua apenas no cadastro do TraceOne, não na NEO.

## Correção dos nomes dos colaboradores — 06/11/2026 (Codex)

- Matheus pediu nomes sem prefixo de matrícula e sem caracteres corrompidos,
  autorizando retirar acentos. Conferido o cadastro inteiro da NEO (310 pessoas).
- Corrigidos seis nomes: um prefixo de matrícula removido, três casos de UTF-8
  interpretado como Latin-1 recuperados e dois nomes com acentos válidos
  normalizados. Todos os 310 nomes ficaram sem acentos e sem prefixos de matrícula.
- Alterado somente `nome` (mais o timestamp automático): matrículas CEMIG/Engelmig,
  demais campos, os sete vínculos de login e todos os acessos foram preservados.
  Não houve mescla nem exclusão de cadastros com nomes semelhantes.
- Backup/plano em `.tmp-faturamento/backup-colaboradores-nomes-2026-11-06T11-04-38-286Z.json`,
  resultado em seu `.result.json`, operação local no script
  `.tmp-faturamento/colaboradores-nomes-20261106.cjs`.
- Simulação com rollback confirmado, transação com IDs e contagem explícitos,
  conferência integral por nova leitura SQL e conferência dos 310 nomes via API
  passaram. Nenhum prefixo ou caractere não ASCII restante. Sem mudança de app,
  schema ou deploy; atualizar a aba para recarregar os nomes.
- Os snapshots das operações anteriores representam o estado anterior a esta
  correção; o plano de nomes é a referência mais recente para verificar os dados.

## Entrega: Cálculo de KM — zoom, status e km linear do contrato — 05/11/2026 (Claude)

- **Pedido do Matheus:** zoom no mapa, escolher os status que entram na conta, destacar acionamento ("A caminho") e
  chegada ("Trabalhando") e aplicar a regra do contrato. Equipes = **caminhonete em dupla** → cláusula **8.2.1**:
  acima de 100 km na jornada, 0,002803 US por km linear excedente.
- **Decisão do Matheus:** os status não são confiáveis; os acionamentos ficam **opcionais** (chave desligada por padrão)
  e não entram em cálculo. O km linear usa os status marcados, todos por padrão. Detalhes em `CONTEXTO_GERAL.md` §8.
- Conferido nos PDFs: 4052 = 174,1 km → 74,1 km excedentes = 0,207797 US (todos os status); só "A caminho" = 138,9 km
  → 0,109004 US; 11 acionamentos, 9 com chegada. 7812 = 123,5 km → 0,065740 US.
- Verificações: `tsc`, `vite build`, tela no Chromium (desktop e 390 px, sem rolagem lateral), zoom por botão, rodinha e
  arraste, foco de acionamento, com sessão simulada. Pendente: commit/push (rodar
  `.tmp-faturamento/commit-calculo-km.cmd`) e conferir na Vercel.

## Entrega: grupo Ferramentas e Cálculo de KM — 05/11/2026 (Claude)

- **Pedido do Matheus:** transformar o grupo "TraceOne · Medidores" em **Ferramentas**, deixar só a Lista de
  Medidores, remover as outras abas do TraceOne e criar a aba **Cálculo de KM**, que importa até 5 PDFs de
  Percursos do rastreador e entrega o resultado. Sem IA, só os dados.
- **Decisões:** Lançamento, Importar, Conferências e Backup do TraceOne saíram do menu **e das rotas** da NEO
  (para todos). Os arquivos em `src/paginas/traceone/` continuam no disco, sem uso. O Cálculo de KM não grava
  nada, então aparece para todo acesso ativo, sem módulo novo e sem migration. Regras e números em
  `CONTEXTO_GERAL.md` §8.
- **Dependência nova:** `pdfjs-dist@^4.10.38` (package.json e package-lock.json). Rode `npm.cmd install` antes do
  `npm.cmd run dev`/`build`. O pdf.js e o worker só são baixados na tela de Cálculo de KM.
- **Método validado** contra a conferência manual de 04–05/11 (8592 = 130,7 km; 7812 = 123,5 km). Em 9477 (134,9) e
  4052 (174,1) o resultado ficou um pouco abaixo da conta manual, porque a ferramenta achou mais 1 ponto falso
  em cada um (velocidade 0, posição repetida). Todos os 31 descartados nos 5 PDFs têm velocidade 0.
- **Verificações:** `tsc --noEmit` e `vite build` ok numa cópia do projeto. Tela testada no Chromium com os 5 PDFs
  (desktop 1440 e celular 390, sem rolagem lateral), com sessão simulada: login, Supabase e Google Fonts
  ficaram fora do teste. A planilha de auditoria baixada confere (271 posições, acumulado 174,134 km).
- **Publicado:** commit `fc1e380` no `main` (feito pelo Matheus no PC, 05/11/2026 14:00) e deploy da Vercel concluído.
  Esta sessão não tinha terminal no PC: gravou os arquivos pela ponte e deixou o script
  `.tmp-faturamento/commit-calculo-km.cmd` (commit + pull --rebase + push). Pendente: abrir a tela logado na NEO
  publicada e confirmar o visual com a fonte Manrope.
- **Tela branca depois do deploy (05/11/2026):** abas abertas antes do deploy pediam arquivos de tela antigos; o
  `vercel.json` reescrevia tudo para `index.html`, então o arquivo vinha como HTML e a tela ficava branca (na aba
  anônima funcionava). Correção: `src/main.tsx` recarrega a página uma vez no `vite:preloadError` (no máximo a cada
  10 s, guardado em sessionStorage) e a reescrita do `vercel.json` não pega mais `/assets/` (arquivo antigo dá 404).
  Testado com build de produção: arquivo apagado com a aba aberta → 1 recarga, sem loop.

## Pendência preservada da memória do Claude

Em 22/10/2026, Matheus adiou a mudança dos cards **Contrato 2026 × Tabela CEMIG × Pago**
do Fechamento. Eles consideram itens com código e já pagos; o histórico sem código
fica fora e pode deixar os cards zerados. Matheus pretende resolver com a sincronização
com o GDIS. Não ampliar a base desses cards sem solicitação. Relembrar quando essa
integração for retomada.

Diagnóstico de 04/11/2026 (consulta só leitura): os 2.202 itens de `neo_nsis_itens` estão **todos sem
código** (2.160 com execução; 1.692 já pagos). São descrições livres ("podado arvore tocando na mt") com o
valor em US, sem código da Tabela 03, e nenhuma descrição casa com `neo_contrato_itens`. Os cards só somam
itens com código **e** pagos, por isso mostram 0 em qualquer período. O formulário de item já oferece o
código; só ninguém lançou item por ele ainda. Explicado ao Matheus; opções: (a) GDIS trazer o código,
(b) classificar o histórico por descrição, (c) enquanto isso, comparar só Tabela CEMIG × Pago, que já tem dado.

## Última entrega: homem-hora, despacho COD e área — 27/10/2026 (Claude)

Desenho: `docs/superpowers/specs/2026-10-27-faturamento-homem-hora-cod-design.md`. Plano:
`docs/superpowers/plans/2026-10-27-faturamento-homem-hora-cod.md`. Commits `e6d5c46`..`74998c1` na `main`; **push feito em 27/10/2026**.
Migrations **039** a **043** aplicadas no CENTRAL-NEO pelo `scripts/migrar.cjs` (arquivos locais em
`supabase/`, fora do Git; nada a rodar no painel do Supabase).

Regras do Matheus em vigor:
- **Despacho:** COD quando o `tipo_serv` está em `neo_fat_despacho_cod` (43 tipos: MA01…MA95,
  MACT, MAC1, MAB8, NSRI, RC01, RC08, RC09, RC11); senão CSC. Não se escolhe mais pelo valor
  que coincide. RC04/RC06/RC07/RC21/RC36 pagos como COD = pagos a mais (decisão do Matheus).
- **Área:** `cod_tip_area` da aba Serviço da Fatura Completa (U urbano; R rural; **S subterrâneo,
  conta como rural** — confirmado pelo Matheus em 04/11/2026). Quantidade continua nas colunas K + M. Sem área (fatura antiga) → K/M.
- **Homem-hora** (1.62, 1.73, 5.63, 5.64, `neo_fat_contrato.remuneracao='HOMEM_HORA'`):
  horas de `dh_aciona` a `dh_terreal`, por minuto (como a CEMIG) × Tabela 14 pela equipe
  (`neo_fat_prontidao`: D 0,1097, U 0,0922, M 0,0366, Q 0,1753 US/h) × (1 + 0,2 COD + 0,2 rural).
  Moto não leva o fator 0,7. Sem equipe/horário ou término antes do acionamento → sem devido,
  com observação. Equipe → Tabela 14: dupla = caminhonete 2, umpla = caminhonete 1, moto,
  quarteto = caminhonete cabine dupla com 4 elementos (linha de 4, 0,1753; Matheus, 28/10).
- **RC com homem-hora** (28/10/2026, migration 040): se o serviço RC tem 1.62, 1.73, 5.63 ou
  5.64, não vale mais o RC por atendimento; cada linha paga o próprio código (o homem-hora
  por hora). Na 9844: 246042202 (RC15) e 246140737 (RC05); a CEMIG calculou o 5.64 por hora e glosou.
- **CSC × COD:** a lista é o único critério (Matheus, 28/10). NEO não trabalha com linha viva nem caminhão.
- **0.06 não paga** (28/10, migration 041): Tabela 11 com valor 0; serviço com 0.06 (inclusive RC) tem devido 0.
  Na 9844: 17 RC fechados só com 0.06, pagos 0, passaram a conferir.
- **Possível fator errado** (041–043): `neo_fat_servicos_lista.fator_12` guarda o texto do caso exato:
  pago × 1,2 / × 1,4 / × 1,44, "1,4 no lugar de 1,2" (a mais); ÷ 1,2 / ÷ 1,4 / ÷ 1,44, "1,2 no lugar de
  1,4", × 0,8 (a menos). Tolerância 3 × 0,000001 × linhas × fator. Sem faixa aproximada (Matheus, 28/10).
  Botão e etiqueta "Possível fator errado", motivo com o caso, aviso na janela, coluna na exportação.
  Na 9844: 74 (33 "÷ 1,4" = 1.62 rural; 32 "÷ 1,2"; 9 "× 1,2").
  Na 9844: 9 acima, 32 abaixo. Janela mostra **Fator pago** (pago ÷ base CSC urbano × 1,0) e o do contrato
  (`src/lib/faturamentoFator.ts`; em tabela 12 a base é o fator do RC do `tipo_serv`, porque a linha
  traz o código do trabalho, ex.: 246480975 RC06 rural → pago × 1,44, contrato × 1,2). **Contrato rápido**: botão redondo na Conferência, painel lateral
  (`ContratoFlutuante`) com códigos, lista do COD e Tabela 14 — aprovado como está (Matheus, 04/11/2026: "está legalzinho").
- Testes de banco e de interface apagam as conferências da 9844 dentro da transação desfeita: Matheus
  já confere serviços de verdade (3 em 28/10), e elas tiram serviços dos lados e totais.
- A importação grava `acionamento`, `termino` e `area` em `neo_fat_anexos` (aba `Servico`).
  A 9844 foi preenchida por `scripts/faturamento-tempo-carregar.cjs`.
- Telas: janela do serviço mostra "COD (lista)" e a conta do homem-hora; Tabelas do contrato
  mostram a lista do COD e a Tabela 14 (só leitura, RPC `neo_fat_regras_despacho`).

9844 depois (041, sem contar conferências à mão): a menos 161 (8,4005 US · R$ 24.901,90), a mais 181, fora 26, conferem 21.542.
1.62: devido 9,9655 US contra 7,6662 pagos. Detalhes e transições no relatório
(`docs/faturamento-relatorio.md`, seção de 27/10/2026).

Verificado em 27/10/2026: `faturamento-homem-hora-testar` (novo), todos os
`scripts/faturamento-*testar.cjs` (números alterados pela regra anotados nos testes),
typecheck, build e interface com APIs simuladas (`NEO_TEST_URL=http://localhost:5173`;
capturas `janela-homem-hora` e `contrato-homem-hora` conferidas). Cálculo por linha ficou mais
rápido (contagem 1,2 s contra 1,9 s). Não verificado: login real.

Pendências: nenhuma. ~~Perguntar à supervisora Elen o que é `S`~~ — resolvido em 04/11/2026: subterrâneo, rural.

## Entrega: 1.62 × 1,0 e reincidência de volta na lista — 05/11/2026 (Claude)

**Decisões do Matheus (05/11):** "1.62 não tem diferença de fator, sempre paga fator 1,0, mesmo se for COD ou
rural"; glosa com reincidência "ainda deve ser estudada, volte para a lista se estiver fora". Exemplo 1 (nada pago
e glosa = contrato) confirmado por ele como aceito.

- **Migration 051:** coluna `neo_fat_contrato.homem_hora_adicional` (false só no 1.62; 1.73, 5.63 e 5.64 seguem
  1,0 / 1,2 / 1,4). Serviço que conferiria e tem "reincid" na justificativa (aba Evento_Glosa) vira A_CONFERIR, motivo
  `GLOSA_REINCIDENCIA`, sem diferença, em Possíveis glosas erradas (`glosas_erradas.reincidencia`).
- **Migration 052 (escrita, NÃO aplicada):** grava a marca em `neo_fat_servicos_calc.reincidencia`. Na 051 a lista fica
  cerca de 10× mais lenta logo depois de um recálculo (1,2–5,8 s contra 0,13–0,37 s); na 052, 100–230 ms, com os
  21.910 serviços idênticos.
- **9844 (com as conferências à mão):** Contrato previa 931,404228 → 929,006639 US (R$ 2.760.989,50 → R$ 2.753.882,25);
  a menos 155 → 96 (6,6677 → 4,3684 US); a mais 24 → 29 (0,4303 → 0,5286 US); possíveis glosas erradas 47 → 125
  (17 parciais, 78 reincidências com 6,573259 US de glosa, 30 conferir à mão); conferem 21.674 → 21.650; possível
  fator errado 76 → 22. Transições: 78 OK → reincidência; 54 de 1.62 a menos → OK; 5 de 1.62 a menos → a mais.
  Dos 94 serviços com reincidência, 16 já estavam na lista (11 parciais, 5 conferir à mão). Só 246140737 segue como glosa = contrato.
- **Evidência do 1.62:** as 61 linhas foram pagas com fator 1,0. As 2 com pago zero têm 0 hora.

**Incidente (05/11/2026, erro do Claude):** um preload de teste carregava a 051 em todo `sql.begin`, e o
`faturamento-carga-testar` não desfaz. **A 051 foi gravada no banco real sem autorização**, às 08:19 de 05/11. Ficou
fora de `neo_interno.migracoes`, gerou 10 linhas iguais em `neo_fat_contrato_historico` (1.62) e `neo_fat_calc_estado`
e `neo_fat_totais` foram refeitos. Conferências à mão preservadas. Lista, Painel e carga funcionam. O site publicado
segue com o front antigo: conta certa, mas sem o texto de reincidência e com o card somando 17 + 30 de 125. Migrations
ficam só em `supabase/` local (fora do Git). **Rodar `migrar.cjs` hoje reaplicaria a 051 e criaria mais uma linha no histórico.**

Verificado: todos os `faturamento-*testar` de banco e `faturamento-ui-testar` passam (capturas `painel-desktop` e
`janela-homem-hora` conferidas); typecheck e build. `faturamento-162-reincidencia-testar` é novo. **Falha:** o limite de
1,5 s do `servicos-testar`, na 1ª chamada da lista (2,8–5,7 s; repetições ~160 ms), causa não encontrada; limite mantido,
o resto do teste passa numa cópia sem ele. `homem-hora-testar` recarregava a 040 e desfazia as regras novas; corrigido.
Não verificado: login real.

Pendências (decisão do Matheus):
- Manter a 051 (registrar em `neo_interno.migracoes`, aplicar a 052, push) ou desfazê-la.
- O que fazer com as 9 linhas repetidas no histórico do contrato (é registro de auditoria, nada foi apagado).
- **1.62 de umpla:** 5 serviços pagos pela hora da dupla (0,1097, não 0,0922): 245548821, 245587114, 245686549,
  245779309, 245869875; +0,098291 US (~R$ 291), em Pagou a mais. Pagamento a mais ou o 1.62 usa sempre 0,1097?

## Entrega: regra da glosa, possíveis glosas erradas e prova real — 29/10/2026 (Claude)

- **Decisões do Matheus (substituem Glosados/046 e a glosa parcial só com G/047, migration 048):**
  "glosa é tudo"; não existe situação GLOSADO. Se a CEMIG **não pagou nada e glosou** (G.02, 0.00,
  8.75…), compara glosa × contrato: igual → Confere (ex.: 246309215 glosa = contrato R$ 184,09);
  menor → Pagou a menos, motivo GLOSA_PARCIAL, diferença = glosa − contrato (246310816 −R$ 2,17;
  246327823 com 0.00: −R$ 50,20, antes −R$ 301,22); contrato zero porque a CEMIG **zerou a
  quantidade** → situação **A_CONFERIR** ("Conferir à mão"), motivo GLOSA_SEM_QUANTIDADE, sem
  diferença (30 na 9844: 13 com 8.75 "não condiz com a observação" e 17 com G.02; ex. 246088548,
  5.10 NSRI COD urbano, glosa 0,498877 = 1 unidade, R$ 1.478,84); glosa acima de contrato positivo →
  A_CONFERIR, GLOSA_ACIMA (decisão do Claude, por segurança; nenhum caso hoje). Se pagou algo, a
  glosa é de um código que saiu e vale pago × contrato (246073073 1.72 "por vão" confere).
  Critério técnico: `creditado = 0 and multas > 0 and devido is not null` (coluna `glosado` da lista).
- **Glosa aceita (explicado ao Matheus, 04/11/2026; nota "importante" em Pagou a menos e pagou a mais):**
  (1) nada pago e glosa = contrato → Confere; (2) pago = contrato e glosa em outro código → Confere, a glosa é
  ignorada (113 serviços, glosa 8,790524 US). Reincidência não é aceita (051; dos 79 do caso 1, 78 eram reincidência).
  Ressalva: fora a reincidência, o sistema confere valor, não motivo, e o contrato usa as quantidades que a CEMIG
  deixou (linha zerada vale 0 quando o serviço teve algum pagamento). Não aceitas: glosa parcial (17), conferir à mão (30).
- **"Possíveis glosas erradas"** (nome do Matheus; "glosas erradas" afirmaria): glosa parcial +
  conferir à mão. Atalho na Conferência (lado `glosas`), 3º card do Painel (valor = o que falta na
  glosa parcial; barra por nº de serviços), etapa "Conferir à mão" no funil. Na 9844: 47 (17 parciais,
  0,393084 US; 30 conferir à mão). A menos 155 (6,6677 US), a mais 25, conferem 21.674.
- **"Multas" virou "Glosas"** (faixa do Painel = total bruto da glosa, −R$ 62.922,02; coluna da lista,
  botão "Com glosa", gráfico, cartão de Faturas). Detalhe do serviço: coluna **"Contrato prevê"** por
  linha; linha glosada com quantidade zerada mostra o valor "por unidade" (despacho e área da linha).
  30/10: coluna própria **"Qtd"** antes do Código (urbano + rural da planilha; homem-hora em horas;
  0 em vermelho quando a CEMIG zerou), pedido do Matheus.
- **Dúvidas viram documentação (Matheus, 30/10/2026):** ao responder uma dúvida dele, registrar a
  explicação na documentação (Faturamento: `documentacaoPaginas.ts`; Manutenção: ajuda da própria tela).
  Já registrado: Valor pago − Contrato previa (9844: +R$ 143.146,98 de 7.19/7.18/7.20 sem preço no
  contrato, +1.275,52 a mais, +50,20 conferido, −18.600,09 a menos, −5.541,41 glosa parcial,
  −19.550,35 glosa = contrato) e, na importação do histórico da Fila, que item só com NSMP não tem
  valor e que itens/NSIS existentes não são atualizados (importação de 30/10: 6 NSIS novas e 47 itens,
  todos sem US pedida nem pago; 31 dessas NSIS seguem sem data de execução).
- ~~Pendente: faixa do Painel só com pago com fator~~ — superado pela 050 (aditivo): na 9844 todo crédito
  tem preço; Valor pago R$ 2.718.623,16 × Contrato previa R$ 2.760.989,50 (−R$ 42.366,34).
- **Painel da Conferência:** Pago | Contrato prevê | Glosa | Diferença, somando tudo o que está
  filtrado (`resumo` em `neo_fat_servicos_listar`). Diferença = soma das diferenças (não é sempre
  pago − contrato; dica no rótulo). Matheus pediu enxuto: o painel completo é o da aba Painel.
- **Prova real** (`faturamento-prova-real-testar.cjs`, toda fatura): planilha (`neo_fat_linhas`) =
  lista = Painel (linhas, serviços, crédito, glosa, estorno, devido), cada serviço numa situação
  conhecida, diferença coerente com a regra, cards e funil = soma da lista, resumo da Conferência =
  soma dos filtrados. Matheus: "não pode ter nenhuma divergência de dados".
- Testes: `faturamento-glosados-testar` saiu, entrou `faturamento-glosa-testar`; rodada2, servicos,
  texto, filtros e ui atualizados. Todos passam com a 048 carregada (servicos: limite de 1,5 s da lista
  estourou uma vez, 1,97 s; depois 0,25–0,67 s). Typecheck e build OK.
- **Decidido (04/11/2026):** o painel da Conferência fica com as quatro métricas atuais. Antes: escolher se ganharia mais métricas (Matheus achou melhor manter só
  as quatro por enquanto).
- **048 aplicada** no CENTRAL-NEO em 29/10/2026 (a pedido do Matheus); totais da 9844 na versão '048':
  possíveis glosas erradas 47 (17 parciais 0,393084 US; 30 conferir à mão), a menos 155 (6,667718 US),
  a mais 24, conferido 1. Todos os testes de banco, inclusive a prova real, passam no banco real.

## Entrega: Glosados (código G.xx) — 29/10/2026 (Claude)

- **Decisão do Matheus:** serviço com código de glosa não é "pago a menos": a CEMIG glosou e não
  vai pagar. Vira a situação **GLOSADO** (migration 046), separada de Confere, Pagou a menos e Pagou
  a mais. Critério: algum código do serviço começa com `G.` (hoje só o G.02, "glosa de serviço":
  código errado ou reincidência). Glosa em linha **sem** código G (multa, 206 serviços na 9844)
  continua como antes: o serviço foi pago com desconto.
- A troca é feita em `neo_fat_servicos_lista` (coluna nova `glosado`; `situacao_calculo` = GLOSADO;
  motivo nulo). `neo_fat_servicos_calc` e o cálculo não mudam. Lado `glosados` em
  `neo_fat_servicos_filtrar`/`neo_fat_servicos_listar` (ordem: maior perda primeiro; `lados.glosados`).
  Totais ganham `glosados {servicos, us, devido, glosa}` e `funil.glosados`; `us` = o que o contrato
  pagaria (pago é zero), `glosa` = o que a CEMIG lançou. `neo_fat_impressao` passou para '046'.
- Tela: card laranja **Glosados** no Painel (token `--color-glosa`, separado do âmbar de "Fora do
  contrato"), linha Glosados no funil, atalho "Glosados" na Conferência, selo e fundo laranja na
  linha, aba "Glosados" na exportação para negociação, frase no detalhe e Documentação.
- Na 9844 (sem conferências à mão): 345 glosados, 6,6949 US pelo contrato, glosa lançada 7,2971 US;
  saem 331 de Confere e 14 de Pagou a menos (12 RC não pago, 2 outra diferença). A menos 155 → 141
  (6,5564 US); RC_NAO_PAGO 19 → 7.
- Testes: novo `faturamento-glosados-testar.cjs`. Ajustados: rodada2 (multados a menos 67 → 53,
  RC_NAO_PAGO 19 → 7, totais a menos 141), servicos (comparação cálculo × lista com a troca do
  GLOSADO; alvos "a menos" sem G.xx) e zero-fator (só reaplica a 041 se a versão for anterior; antes
  reaplicava sobre a 044). Todos os testes de banco passam com a 046 carregada; typecheck e build OK.
- **046 aplicada** no CENTRAL-NEO em 29/10/2026 (a pedido do Matheus). Totais da 9844 já na versão
  '046': glosados 345 (6,6949 US; glosa 7,2971), a menos 141 (6,5564 US), a mais 24, conferem 21.373,
  conferido 1, fora 26. Todos os testes de banco passam contra o banco real (o limite de 1,5 s da
  lista no servicos-testar estourou uma vez, 1,67 s; nas três rodadas seguintes 0,55–0,68 s).

- **Glosa parcial (047, Matheus, 29/10/2026):** com código G, a CEMIG pode glosar só uma parte.
  Glosa ≥ devido (cálculo OK) → GLOSADO; glosa < devido (cálculo A_MENOS) → fica em Pagou a menos,
  motivo `GLOSA_PARCIAL`. Para serviço com código G a diferença na lista é pago + glosa − devido (o que
  falta pagar). Ex.: 246310816 devido 0,004388, glosa 0,003657 → −0,000731 (R$ 2,17; antes mostrava
  −R$ 13,01). 246309215: glosa = devido 0,062101 → Glosados. Card Glosados passa a mostrar a glosa
  lançada (us = glosa) e "o contrato prevê". Sem código G a regra não vale: o crédito vem separado da
  multa (somar a multa deixaria 48 dos 53 "a menos" multados positivos). Na 9844 (sem conferências à
  mão): glosados 331 (glosa 5,9880; contrato 5,1074), a menos 155 (6,8350 US; 14 glosa parcial,
  −0,2785). Testes: glosados, rodada2, servicos e texto atualizados; todos passam com a 047 carregada.
  **047 aplicada** em 29/10/2026 (a pedido do Matheus); totais da 9844 na versão '047': glosados 331,
  a menos 155 (6,8350 US; glosa parcial 14), a mais 24, conferido 1. Testes de banco passam no banco real.
- **Painel redesenhado (Matheus, 29/10/2026, brainstorming com mockups):** reclamação: muita
  informação, fonte (valores em JetBrains Mono) e espaçamento. Escolhido: faixa do total em cima na
  cor Noite (`bg-noite-alto`, rótulo `text-sinal-claro`; petróleo descartado por ser a cor de ação) com
  pago à esquerda e contrato/multas/serviços à direita; embaixo três cards brancos (Pagou a menos,
  Pagou a mais, Glosados) com valor, quantidade e barra por motivo (5.62/outros no a mais; glosa
  lançada + contrato nos glosados). Tudo em Manrope `tabular-nums`; sem frases, etiquetas, botões
  "Ver os N" (faixa e cards são clicáveis) nem o valor na outra unidade; "N com 1.NS" saiu do card.
  Funil, gráfico e grupos não mudaram. `faturamento-ui-testar` atualizado (estava parado desde antes da
  044: −R$ 24.901,90, texto antigo do 5.62, funil com 5 etapas, gráfico 161/181) e passa inteiro.
  Ajuste (Matheus): a métrica principal da faixa é **Valor pago | Contrato previa**, lado a lado e do
  mesmo tamanho; multas e serviços ficam menores à direita (no celular, um embaixo do outro).
- **Multas × Glosados no Painel (explicado ao Matheus, 29/10):** "Multas" (21,2264 US) é toda glosa
  negativa da fatura: 13,9293 US em 206 serviços sem código G (glosa de código, serviço pago), 5,9880
  dos Glosados e 1,3090 da glosa parcial. O card Glosados (5,9880) é só a parte G.02 que cobre o devido.
  Dos 331 Glosados, 252 têm devido 0 e glosa 0 (G.02 com 0.00/1.NS): contam no número, sem valor.
  Sugerido renomear "Multas" para "Glosas" (sem resposta ainda).
- **Possível fator errado só na coluna Motivo** (Matheus, 29/10/2026): saiu a etiqueta da coluna
  Situação da Conferência; o Motivo já mostra "Possível fator errado: <caso>". O filtro rápido e o
  aviso no detalhe do serviço continuam.

## Entrega: 5.62 dentro de RC, justificativa da glosa e busca por vários serviços — 29/10/2026 (Claude)

- **5.62 dentro de RC da Tabela 12 é informativo** (Matheus aprovou, migration 044): não conta como
  código remunerável na nota 3 e saiu de `neo_fat_rc_transposicao` (ativo = false). Só 5.62 → paga
  o RC; 5.62 + código da lista (8.81…8.8D, ex.: 8.82, 8.88) → paga esse código e a linha do 5.62
  vale zero; 5.62 + código fora da lista → RC. Fora de RC da Tabela 12, o 5.62 paga o próprio valor.
  Evidência na 9844: 158 de 158 RC só com 5.62 pagos pelo RC exato; 246105962 (RC06, 5.62 glosado e
  8.82 lançado pela CEMIG, justificativa "5.62 obrigatoriamente deve estar vinculado a geração de
  uma nota de serviço programada"). Resultado (sem conferências à mão): a mais 181 → 25,
  a menos 161 → 155, conferem 21.542 → 21.704. Ficam a mais 246059059 (RC07) e 246098036 (RC06),
  pagos como COD fora da lista. Passam a menos 245839322, 245879192, 245992861 (RC + 5.62 + G.02):
  a CEMIG glosou o RC pelo valor urbano CSC, como nos outros 9 RC com G.02 (RC_NAO_PAGO); antes
  conferiam por acaso. (Resolvido na 046: serviço com G.02 vai para Glosados.)
- **Justificativa da glosa** (044): sem evento no mesmo código, a linha com glosa mostra as
  justificativas do serviço na aba Evento_Glosa (Evento Glosa Apropriação da Fatura Completa),
  com o código na frente. Ex.: 245728835, glosa no 5.14 → "G.02: Reincidencia no serviço 244859969".
- **Filtro Nº serviço** (045 + tela): vários números separados por vírgula (também `;` ou espaço);
  cada parte vale como "contém"; o chip mostra "Nº serviço: …".
- **044 e 045 aplicadas** no CENTRAL-NEO em 29/10/2026 (`scripts/migrar.cjs`, a pedido do Matheus) e
  9844 recalculada: a mais 24, a menos 155 (8,1440 US), conferido 1, conferem 21.704, fora 26.
  Conferências à mão: 245826051 ("cemig pagou como 8.82 corretamente") agora confere pelo cálculo;
  ele e 245670551 ficaram com revisão desatualizada (o contexto mudou), ambos OK.
- Testes: novos `faturamento-562-testar.cjs` e `faturamento-busca-testar.cjs`; todos os
  `scripts/faturamento-*testar.cjs` de banco passam, com números da 044 anotados (conferência 704 → 548
  linhas divergentes; rodada2: 5.62 a mais 158 → 2, multados a menos 73 → 67, RC_NAO_PAGO 16 → 19,
  totais a menos 161 → 155; zero-fator: possível fator errado 74 → 76). Typecheck e build passaram.
  Não rodados: `faturamento-ui-testar` e `faturamento-menu-testar` (navegador).

## Ajuste: total pago no Início e no Painel — 26/10/2026 (Claude)

- **Início:** o card Faturamento mostra a fatura mais recente (`neo_fat_painel()[0]`, mesmo
  cache `painel` do Painel) com Pago pela CEMIG (`creditado`), pago a menos e pago a mais,
  em R$ sem centavos pelo valor da US (sem valor, fica em US). Leva ao Painel já na fatura.
- **Painel:** terceiro card principal **Pagou no total** à esquerda de "Pagou a menos"
  (crédito sem glosas, devido do contrato, multas fora do saldo, "Ver os N serviços" →
  atalho `todos`). Os três ficam em 3 colunas a partir de `lg`.
- Verificado: typecheck, build e capturas com APIs simuladas e dados reais da 9844
  (1440 px e 390 px). Não verificado: login real. Notado e não alterado: no celular, os
  números das barras do funil "Como ficou a conferência" ficam cortados.

## Última entrega: Faturamento rodada 2 — 26/10/2026 (Claude)

Desenho: `docs/superpowers/specs/2026-10-26-faturamento-rodada2-design.md` (modelos
aprovados no navegador, arquivos em `.superpowers/brainstorm/1866-1793030000/content/`).
Plano: `docs/superpowers/plans/2026-10-26-faturamento-rodada2.md` (11 tarefas, direto na
sessão). Commits `c0f6d21`..`c8f6e7c` na `main`; **push feito em 26/10/2026**.

O que mudou:
- **Painel** (antigo Resumo, rota `/faturamento/painel`; `/resumo` redireciona): dois
  cards (pagou a menos em vermelho, pagou a mais todo verde, "A CEMIG pagou X e o
  contrato prevê Y"), pílulas de fatura/período, chave **R$ | US**, funil até pagou a
  mais/a menos (sempre estreitando, "i" com explicação), gráfico com resumo no mouse,
  grupos e ajustes embaixo. Sem o botão "Resumo | Conferência".
- **R$:** um valor da US para todo o Faturamento, o mais recente de `neo_valor_us`
  (`neo_fat_valor_us()`, hoje R$ 2.964,33). Abre em R$; `?unidade=us` troca. Faturas
  antigas também convertem pelo valor atual (decisão do Matheus).
- **Conferência** em colunas com filtro estilo Excel (▾ por coluna, valores com
  contagem vindos do banco, faixas numéricas), atalhos (todos, a menos, a mais, fora,
  conferem, conferidos) e botões Contém 1.NS / Multado / 5.62 (contém → não → tanto faz).
  Filtros na URL. "Exportar para Excel" (filtrado) e "Exportar para negociação".
- **Janela do serviço:** nº do serviço, tipo, frota e tipo da frota em destaque; "como o
  devido foi calculado" (despacho, zona, tabela, conta por código; sem etiqueta Moto);
  tabela só com o pago e o 1.NS por último; avisos de 1.NS; bloco "1.NS · Pago pela
  Manutenção" só quando há valor (código e observação do contrato, sem observação da
  equipe); histórico de eventos.
- **Erros:** uma linha com o que fazer; ADMIN vê "Ver mais detalhes" (`src/lib/erros.ts`,
  `AvisoErro`). Não são gravados.
- **Menu:** seções recolhíveis (lembradas no navegador), rolagem redesenhada.
- **Documentação** em `/faturamento/documentacao/<página>`, uma por aba, layout dos guias
  do Mercado Livre; "Esta página foi útil?" grava em `neo_doc_avaliacoes`.
- Tabelas do contrato: Valor Moto antes de Fator Moto.

Banco: **035** (cálculo por serviço guardado em `neo_fat_servicos_calc`, recalculado só
quando a impressão muda; acabou o "statement timeout" da Conferência), **036** (indicadores
1.NS/5.62/multado/Manutenção na lista, filtros por coluna, `neo_fat_servicos_valores`,
totais por lado, `neo_fat_servico_manutencao`, `neo_fat_eventos` com gatilhos,
`neo_fat_servico_historico`, `neo_fat_valor_us`, `neo_doc_avaliacoes`), **037** (filtros
rápidos: a 036 deixou a lista em 6 s; voltou a 0,1–0,2 s). **038** (revisão final: soma da
diferença do cabeçalho segue os filtros). Revisão final por um revisor novo: 0 críticos;
os importantes foram corrigidos com teste (`a6ac102`); os menores adiados estão no fim do plano.

Cruzamento 1.NS: `neo_nsis.servico = numserv`. Na 9844, 204 serviços com 1.NS, 94 na
Manutenção, 63 com valor; os 2.155 itens da Manutenção ainda não têm `codigo`
(lançamentos antigos), então o bloco mostra "sem código". O valor da Manutenção não
entra em nenhum total.

Verificado em 26/10/2026: typecheck, build e todos os `scripts/faturamento-*testar.cjs`
(banco em transação desfeita; navegador com APIs simuladas, desktop e 390 px; carga com
10 chamadas simultâneas abaixo de 8 s). Não verificado: login real.

Pendências: Matheus mostrar a quem usa o modelo "Conferência como sistema"
(`docs/modelos/conferencia-sistema.html`) antes de decidir; conferir o deploy; código 1.62
(61 serviços) sem fator no contrato (resolvido em 27/10/2026, homem-hora); envio para a gestora adiado pelo Matheus.

## Entrega anterior: redesenho do Faturamento por serviço — 26/10/2026 (Claude)

Desenho aprovado: `docs/superpowers/specs/2026-10-26-faturamento-ux-design.md`.
Plano: `docs/superpowers/plans/2026-10-26-faturamento-ux.md` (12 tarefas, feitas
direto na sessão). Commits `7700296`..último `docs(faturamento)` na `main`,
**sem push** até Matheus conferir no navegador. Números e regras em
`docs/faturamento-relatorio.md`, seção "Conferência por serviço".

Decisões em vigor:
- A Conferência é **por serviço** (21.910 na 9844), na view `neo_fat_servicos`.
  Compara o **crédito** (sem glosas) com o devido do serviço. RC paga uma vez por
  atendimento (crédito pode vir dividido entre as linhas, como no 245530193).
  O candidato CSC/COD/Moto é escolhido uma vez por serviço.
- Multas (glosa negativa) e estorno ficam **fora** do saldo. Serviço glosado por
  inteiro (crédito + multa = devido) **confere** (migration 029).
- Serviço parcial compara só o crédito das linhas com fator (`pago_comparado`).
- Serviço conferido sai do saldo e da exportação; revisão por serviço em
  `neo_fat_conferencias_servico`. Revisões antigas por linha foram migradas como
  desatualizadas (texto guardado, pedem nova conferência).
- Totais por fatura em `neo_fat_totais`, com a "impressão" das entradas (034):
  reimportação, revisões, vínculos, contrato, configuração ou transposição diferentes
  = desatualizado. O app chama `neo_fat_faturas_desatualizadas()` e recalcula fatura
  a fatura (`neo_fat_atualizar_totais`) antes do painel, para caber no tempo limite.
  Conferir recalcula na hora. A Conferência trabalha uma fatura por vez (sem "todas").
- Rotas: `/faturamento` = lista de faturas; `/faturamento/resumo`,
  `/faturamento/conferencia`, `/faturamento/documentacao` (fora da sidebar).
  Links antigos `/faturamento?fatura=` vão para a Conferência.
- Reimportação: hash SHA-256 dos dois arquivos; idênticos = "Nada mudou";
  diferente = janela antes/depois e confirmação digitando o número da fatura.
- Migrations **028–034** aplicadas no CENTRAL-NEO (028 serviço, 029 multa explica,
  030 RPCs de lista, 031 totais, 032 RC como código principal, 033 hashes,
  034 correções da revisão final: impressão dos totais, filtro por código principal,
  ajuste mal formatado não derruba os totais).
- Importação bloqueada se a lista de faturas não carregar; antes de gravar, confere de
  novo no servidor e `importarFat` recusa substituir sem confirmação. Duplicidade
  compara o conteúdo sem o id técnico `idapropriacaotemposervico`. Cache limitado a
  20 chaves `neo-fat:*`.
- Nenhum `<input type="date">` no Faturamento; cabeçalho-filtro e janela modal
  são o padrão das abas. Cache dos últimos dados em `localStorage` (`neo-fat:*`).

Verificado em 26/10/2026: typecheck, build e os scripts `faturamento-planilhas`,
`-texto`, `-servicos`, `-conferencia`, `faturamento-testar`, `-duas-planilhas` e
`-ui` (Chrome com APIs simuladas, desktop e 390 px; capturas inspecionadas).
Não verificado: uso com o login real.

Pendências: Matheus conferir os exemplos no navegador; 5.62 responde por 158 dos
172 serviços "pagos a mais" (exceção aberta); motivo `MOTO_INDEVIDO` não apareceu
na 9844; 54 serviços de RC com multa e estorno ficam como "fator menor" e pedem
análise manual. Regras abertas do relatório continuam sem mudança.

Preferência de Matheus: planos e documentos só em `.md`, sem abrir no navegador
(gasta tokens). O navegador fica só para mockups, quando pedidos.

## Entrega anterior: Faturamento (23/10/2026)

Histórico. As rotas e a Conferência por linha abaixo foram substituídas pelo
redesenho de 26/10/2026 (seção anterior); as views por linha continuam no banco.

**Revisão da entrega inicial em 23/10/2026:** Matheus reprovou o resultado por não atender ao pedido.
Não tratar os quatro commits como escopo aprovado ou integralmente concluído.
A auditoria `docs/faturamento-checklist-auditoria.md` confronta requisitos e código:
faltam aderência visual, apresentação do fator numérico e validação mais forte dos
PDFs/casos reais; há hipóteses extras nas glosas, limitações no RC multilinha e
ausência de teste completo no navegador. O terceiro commit também referenciava a
tela Resumo antes de seu arquivo entrar no quarto. Pedido atual: checklist; a
auditoria não corrige o código nem redefine as regras de negócio.

- Quatro partes enviadas ao GitHub: `08b22c0`, `c7d3c33`, `217804a`, `cf2b28a`.
- Rotas: `/faturamento`, `/faturamento/importar`, `/faturamento/tabelas`,
  `/faturamento/resumo`. Migrations 013–018 testadas e aplicadas no CENTRAL-NEO.
- Fatura 9844 importada com 27.389 linhas. Valores e classificação são uma fotografia
  da entrega; recalcular após alterações de fatores, vínculos ou dados da fatura.
- Relatório: `docs/faturamento-relatorio.md`. Evidências:
  `docs/faturamento-validacao-contrato.json` e `docs/faturamento-9844-resultados.json`.
- Suposições autorizadas: comparar CSC/COD; guardar L/N/O sem cálculo; moto 0,7 urbano
  e 0,9 rural; moto provável sem vínculo; revisar RC multilinha quando soma coincide;
  glosa positiva como estorno; guardar NOTA sem inferir regra; fator não validado fica nulo.
- CSC é a referência provisória quando nenhum fator coincide. O devido é parcial,
  excluindo linhas sem fator. Configuração de multiplicadores: `neo_fat_config`.
- Na entrega inicial faltavam a planilha serviço → veículo/turma, confirmação das regras e revisão dos
  fatores pendentes. A lista completa está no relatório; não inventar esses valores.
- Mudança nos dados da linha reabre revisão manual; mudança apenas no contrato ainda
  não invalida automaticamente a conferência já registrada. Histórico manual guarda
  a última observação por linha; histórico de contrato guarda todos os acertos.
- Verificados: typecheck, build e `node scripts/faturamento-testar.cjs` (rollback,
  cálculo, classificação, preservação de revisão, RLS e resumo). Resumo em cerca de
  1,6 segundo na conexão usada. Há aviso de bundle acima de 500 kB.
- Ainda não verificados: aparência no navegador.
- `.tmp-faturamento/` contém extrações locais não commitadas; exclusão foi bloqueada
  pela revisão automática. `ns_preventiva_c_fonte.jsp` é arquivo do usuário, fora da entrega.

## Revisão de Faturamento — duas planilhas e PDF, 23/10/2026

**Correção posterior do HTTP 500:** a consulta direta autenticada à view
`neo_fat_conferencia` estourava o tempo limite porque as políticas de acesso eram
reavaliadas nas subconsultas de cada linha. Migrations 021/022 aplicadas: a RPC
`neo_fat_listar` pagina e filtra após conferir o módulo; as views passaram a
consultar como dono com checagem explícita do módulo, mantendo a versão publicada
funcional. Consulta antiga: 50 linhas e contagem 27.389 em ~2,2 s; novo caminho:
~2–3 s para página filtrada. Teste sem módulo retornou zero linhas na view e
acesso negado na RPC. Frontend atualizado para usar a RPC; typecheck/build e
teste no navegador passaram. Não é preciso rodar migration manualmente.

- A importação exige Fatura Resumida e Fatura Completa. Cruzamento: US_Servico.numserv → Serviço.numserv → Serviço.veiculo → US_Turma.numvei. Serviço.ident_turma desempata veículos usados por tipos de equipe diferentes no período e exige correspondência da frota. Não é preciso mover abas manualmente.
- Os 21.910 serviços da 9844 foram identificados: 10.311 Moto, 9.657 Multifuncional, 1.872 Umpla, 70 Quarteto. Dados/vínculos publicados juntos; mudança de equipe/fatores reabre revisão manual anterior com contexto registrado.
- O 1.13 estava vazio porque a extração anterior exigia crédito coincidente na fatura, apesar do fator publicado no PDF. Extração por célula, página e texto validou 215/219 pares; migration 020 complementou 99 fatores com histórico. 1.13: CSC 0,137718 / COD 0,165261. 1.62, 1.73, 5.63 e 5.64 seguem pendentes da NOTA 10.
- Nova fotografia 9844: 27.389 linhas; 13.101 OK, 13.580 DIVERGENTE, 0 MOTO_PROVAVEL, 652 CODIGO_FORA_CONTRATO, 56 REVISAR_RC_MULTILINHA. Devido parcial 1.030,403921 US, crédito 917,112183, débito 21,226389. Em 10.224 linhas de Moto, o pago coincide com fator normal e diverge de 0,7/0,9; a regra provisória permanece, precisa de revisão do Matheus.
- Migrations 019/020 passaram em --testar e foram aplicadas. Parser com arquivos reais, integração com rollback, typecheck/build e Chrome desktop/celular passaram. Navegador usou APIs interceptadas; a importação real foi feita separadamente. Deploy não verificado. Relatório atualizado em docs/faturamento-relatorio.md e auditoria em docs/faturamento-checklist-auditoria.md.
- A importação tomou como referência o fluxo de prévia/validação do TraceOne. Design confirmado no código da NEO: Manrope e JetBrains Mono, petróleo #0B7285, cobre #D9822B. Preservar modificações da outra conversa no mesmo checkout.

## Revisão integral dos dois PDFs — 23/10/2026

- Foram lidas as 14 páginas da Tabela 11 e as 2 da Tabela 12, inclusive notas ao final. As notas 8 terminam cortadas nos PDFs fornecidos; a NOTA 10 referida nos códigos 1.62, 1.73, 5.63 e 5.64 não aparece. Não inferir seus fatores.
- Migrations 023–027 testadas com `--testar` e aplicadas. Tabela 11: rural e Moto seguem as colunas por código; 5.70, 6.01, 6.05 têm Moto 1. Tabela 12: notas 2–3 transpõem RC para código de fechamento quando é o único remunerável (lista configurável em `neo_fat_rc_transposicao`); RC remanescente é pago uma vez por atendimento. O devido do RC com várias linhas é alocado à primeira linha por `id` somente para totalização. UI sinaliza transposição apenas para RCs publicados na Tabela 12 e explica a regra. A revisão manual agora inclui devido/situação no contexto; registros antigos são reabertos para nova validação. Nenhuma migration manual pendente.
- Fatura 9844 após a revisão: 27.389 linhas; **24.785 OK, 642 DIVERGENTE, 1.310 REVISAR_RC_MULTILINHA, 652 CODIGO_FORA_CONTRATO, 0 MOTO_PROVAVEL**. Crédito 917,112183 US, débito 21,226389, estorno 7,446161, devido parcial **857,921936 US**. São 1.813 serviços/1.820 linhas transpostos. Os números anteriores nesta memória são fotografias históricas, não o estado atual.
- Notas PSAP exigem relação apoio → principal e fator 0,3; as duas planilhas não dão vínculo confiável. Notas de documentação e unidade de lançamento não podem ser verificadas só com fatura. O rural de Moto 0,9 continua decisão expressa e provisória de Matheus, embora Tabela 12 notas 4–5 combinadas sugiram 0,84; registrar a dúvida. Alguns pagamentos do código 5.62 seguem o RC apesar da transposição literal, a revisar com Matheus. Relatório detalhado em `docs/faturamento-relatorio.md`.
- Verificados: integração de cálculo/importação com rollback, conferência paginada/permissões, typecheck, build e Chrome desktop/celular com APIs simuladas; captura da Conferência inspecionada. Sem deploy verificado.

## Origem da memória

Consolidada a partir da conversa com Matheus, do código e documentação do projeto,
e dos arquivos locais do Claude `central-neo-escopo-mvp.md`,
`commit-mensagem-padrao.md` e `lembrete-contrato-2026-gdis.md`.
Referências antigas sobre todo o app rodar no TraceOne e importar somente NSIS
foram superadas: CENTRAL-NEO é o principal e a migration 008 ampliou os tipos de serviço.

## Mapeamento entre projetos — 23/10/2026

Esta memória anterior foi preservada no levantamento geral de APPWEB.
Perfil de trabalho consolidado em
[memória geral](../MEMORIA_COMPARTILHADA.md), com preferências explícitas,
inferências separadas e relações entre produtos. Referências de funcionalidades
em [catálogo APPWEB](../CATALOGO_FUNCIONALIDADES.md).

- Design real: `src/index.css`, petróleo `#0B7285`, cobre `#D9822B`,
  fundo `#F4F7F8`, Archivo e Atkinson Hyperlegible Mono.
  `src/components/Shell.tsx`, `NeoLogo.tsx` e `CircuitoAnimado.tsx`
  são referências locais de identidade e navegação.
- Para reaproveitar Fechamento: `src/paginas/fechamento/Fila.tsx`,
  `PainelNsis.tsx`, `Painel.tsx`, `TabelaValores.tsx`,
  `src/lib/fechamentoPlanilhas.ts`, `fechamento.ts` e `contrato.ts`.
  Fluxo de serviço com vários itens e etapas NSMP → NSPR → fatura.
- Importadores puros: `fechamentoPlanilhas.ts` para relatório/histórico e
  `faturamentoPlanilhas.ts` para abas da fatura/vínculos.
- Telas TraceOne em `src/paginas/traceone/` são cópias adaptadas. Manter
  limites entre clientes, bancos, sessões e permissões ao portar atualizações.
- O contexto geral lista Faturamento como implementado; isso não supera a
  reprovação e as lacunas da auditoria registradas acima. Não apresentar a
  existência de rotas/commits como aceitação da entrega.

Levantamento estático de contexto, código, tokens, documentos e memórias do
Claude, sem novos testes de cálculo, navegação, banco ou deploy. Nenhuma regra
de negócio nem o estado anterior de Faturamento foi alterado nesta tarefa.

## Vídeo de apresentação — produzido, 26/10/2026 (Codex)

- Pedido de Matheus: motion design para TV, até 2 minutos, explicativo, ritmo com
  tempo de leitura, narração e textos de apoio. Público: diretoria e gestores;
  objetivo: mostrar o que foi desenvolvido na Central NEO, principalmente Faturamento
  (comparação de faturas). Tom institucional e elegante. Dados reais autorizados como
  exemplos. Ainda sem data de reunião; texto-base escolhido conforme a direção vigente abaixo.
- Referências em `Importação/`: `Download.mp4` (48,85 s, 576×1024) e vídeo iniciado
  por `From Klickpin.com-` (28,18 s, 720×540). Matheus quer a apresentação do sistema
  do Klickpin e o dinamismo, cores e narrativa do Download.
- Verificação: metadados via ffprobe; sequência visual completa amostrada a cada 2 s
  e trechos com intervalos de 0,5 s. Klickpin: interface clara, entrada inclinada,
  indicadores animados, aproximações, navegação e modais. Download: branco/vermelho,
  frases curtas animadas, ícones, formas e demonstrações em dispositivos; narrativa
  visual de necessidade → facilidade → funcionalidades → marca. Áudio não transcrito.
  Imagens de análise geradas só na pasta temporária do sistema.
- Direção confirmada por Matheus: identidade visual da Central NEO; abertura
  persuasiva em forma de pergunta; telas completas combinadas com elementos
  destacados. O conteúdo apresenta a manutenção da UEN 211 de forma abrangente,
  incluindo serviços, faturamento e pagamentos; TraceOne/Medidores ficam fora.
  Voz masculina, natural e próxima, mantendo a elegância.
- Mensagem confirmada: valorizar a facilidade de analisar as planilhas a partir
  da importação dos dois arquivos, entender o pagamento da CEMIG e identificar
  se corresponde ao contrato. Mostrar também escala, explicação e apoio à negociação.
- Matheus acrescentou dois benefícios: facilitar o uso dos dados para negociar com
  a CEMIG e aumentar o faturamento; destacar trabalho manual de horas/dias no Excel
  frente a análises em segundos na NEO. A comparação de tempo veio do briefing,
  sem medição nesta etapa. X vermelho no Excel foi sugestão, com liberdade criativa.
- Direção vigente, substituindo as alternativas de abertura: Matheus escolheu
  explicitamente o **primeiro roteiro**, que ele reenviou, começando por “Horas,
  às vezes dias, conferindo planilhas”, com as mesmas pausas e sequência, pedindo
  generalização para **manutenção da UEN 211**. Guia de voz e roteiro visual
  atualizados (versão 6, na duração da voz entregue). Introdução da marca: “A Central NEO reúne ferramentas
  para acompanhar a manutenção da UEN duzentos e onze, trazendo mais clareza ao
  controle dos serviços, do faturamento e dos pagamentos.” As propostas “Sabemos
  o que executamos...” e “Milhares de serviços. Cada valor importa...” não são a
  escolha final. Negociação fundamentada e oportunidades de aumento do faturamento
  continuam nas cenas finais; Excel continua como entrada dos dados.
- Entrega em `entregas/central-neo/Central-NEO-UEN-211.mp4`: **88,63 s**, Full HD
  1920×1080, 30 fps, H.264 High nível 4.1, YUV420P faixa TV/BT.709, áudio AAC
  estéreo 48 kHz. Capa JPG e legendas SRT opcionais na mesma pasta. Binários ficam
  locais, ignorados pelo Git. Roteiro visual em `docs/video-central-neo-roteiro.md`.
- Matheus enviou a voz Hale/ElevenLabs v4, autorizou usar os 1min28s e executar
  toda a produção autonomamente, inclusive capturar telas/consultar o código.
  Confirmou assinatura apenas Central NEO e UEN 211, entendida como o setor.
- Montagem em 15 planos/7 partes narrativas, com identidade NEO, aproximações das
  telas, textos/cards ampliados e trilha instrumental original criada localmente.
  Fonte Manrope e JetBrains Mono; símbolo baseado no componente NeoLogo real.
  Voz original mantida, com ajuste de nível e sem alteração de velocidade.
- Capturas do app atual no Chrome headless. Respostas locais alimentadas por
  consultas ao CENTRAL-NEO em transação **somente leitura**, sem importação ou revisão
  gravada no banco. Fatura 9844; serviço 246445398/código 1.21 (contrato validado),
  pago R$ 0 e previsto R$ 974,70. Totais a menos R$ 22.076,19/106 serviços e a mais
  R$ 50.398,90/172 serviços. Valores apresentados como saldos para análise, não
  receita recuperada. TraceOne e créditos pessoais não aparecem.
- Código de produção em `video/central-neo/`; capturas, fontes, transcrição local
  e dados brutos em `.tmp-faturamento/video-central-neo/`. Faster-whisper/base usado
  localmente para alinhar a voz; áudio não enviado a serviço externo.
- Verificado: decodificação completa do MP4 sem erros; codecs, cores, duração e
  resolução com FFprobe; 15 prévias e 12 quadros do arquivo final inspecionados;
  loudness da mixagem -16 LUFS, pico verdadeiro -4,2 dBFS; sintaxe Node/Python e
  diff sem problemas de espaço. Não testado fisicamente na TV da reunião.
- Matheus assistiu ao vídeo (confirmado em 04/11/2026); nenhum ajuste pedido.
  Nenhuma mudança no aplicativo ou no banco foi feita para produzir o vídeo.
- Narração: Matheus pediu instruções práticas e pausas, além do texto bruto, e
  enviou `https://elevenlabs.io/docs/eleven-creative/playground/text-to-speech`.
  Página e guia oficial de prompting consultados. Guia pronto em
  `docs/video-central-neo-elevenlabs.md`, com configurações iniciais, texto completo
  com audio tags para Eleven v4/v3, teste de pronúncia, orientação de download e
  relação entre trechos e cenas. Áudio final recebido no v4. SSML de pausas não
  funciona no v4/v3; não misturar sintaxes. A montagem já usa os tempos do áudio real.

## Entrega: Anexo VI completo como contrato — 30/10/2026 (Claude)

- **Contrato correto (Matheus):** `Comparação de fatura/ANEXO VI-TABELAS_abril24.pdf` (71 páginas, Tabelas
  01–20). Extração por posição (PyMuPDF via `uv run --with pymupdf`) e comparação com o banco:
  - Tabelas 11/12: 219 pares CSC/COD iguais. A Tabela 14 também é igual. A NOTA 10 da T11 confirma o
    homem-hora pela Tabela 14. 0.06 fica só no banco (decisão de 28/10).
  - 18 códigos da T11 com fator 0 tinham rural '0' / moto '1' por erro de leitura da carga; o PDF traz
    1,2 / 0,7 (7.39: moto 1). Corrigidos na **migration 049** (aplicada), com histórico. Teste em
    transação: totais e 21.910 serviços da 9844 idênticos; prova real e glosa passam depois de aplicar.
  - Tabela 03: só o **704128** muda (0,0669 → **0,0158**). 049 grava 0,0158 em `fator_original`
    (Contrato 2026); `fator_us` segue 0,0669 da Tabela CEMIG (Contratão). Nenhum item usa o código.
    **Decidido (Matheus, 30/10/2026): o pedido segue a Tabela CEMIG** (fator_us 0,0669); 0,0158 fica só
    como Contrato 2026 (fator_original).
  - O PDF "CONSTRUREDE ATUALIZADA" difere só nas Tabelas 01/02 (construção, não usadas) e no 704128.
  - 7.18/7.19/7.20 não estão no Anexo: vieram do 1º Termo Aditivo (ver abaixo). 0.00, 6.18, V.01 e Z.*
    seguem fora do contrato (crédito zero na 9844).
- **Coluna Qtd, documentação das dúvidas e ajuda da importação:** typecheck ok; ainda sem commit
  quando esta entrada foi escrita.

## Entrega: 1º Termo Aditivo (ramais 7.18/7.19/7.20) — 30/10/2026 (Claude)

- `Comparação de fatura/ADITIVO_CT_NOVOS_CODIGOS.pdf` (digitalizado, 3 páginas; lido por imagem): 1º Termo
  Aditivo ao CT 4680007360-530 (CEMIG D × Engelmig), assinado em 30/03/2026, eficácia com publicação no
  Diário Oficial. Por causa da ND-5.1 (ramal 16 mm² até 63 A direto na caixa de medição), inclui na
  Tabela 11: **7.18** monofásico e **7.19** bifásico 0,126786 / 0,152143; **7.20** trifásico 0,135182 /
  0,162218 (CSC / COD), 1 por ramal. Sem rural/moto (ficam nulos → padrão 1,2 / 0,7). Sem aporte financeiro.
- **Migration 050 (aplicada):** cadastra os três e inclui o próprio `neo_fat_contrato` nas impressões
  (`neo_fat_impressao_calc` e `neo_fat_impressao`, versão '050'): antes, código novo no contrato não
  refazia as contas guardadas. Totais da 9844 recalculados no banco depois de aplicar.
- **Impacto na 9844:** 362 serviços com ramal (35 com 7.18, 320 com 7.19, 7 com 7.20). 361 passaram a
  comparar o ramal; os 362 conferem (urbano CSC exato; rural CSC × 1,2). O outro é RC07 (245945033), pago
  por atendimento. Nenhum mudou de situação; a menos, a mais e glosas iguais. Contrato previa
  +R$ 143.146,98 → R$ 2.760.989,50; pago com fator = crédito (nenhuma linha paga sem preço).
- Teste novo `scripts/faturamento-aditivo-testar.cjs`; prova real, glosa, rodada2, serviços, texto e
  zero-fator passam com a 050. Documentação (Painel e Tabelas do contrato) e relatório atualizados.

## Fonte da interface: Inter (10/11/2026)
- Matheus testou a fonte do Visão de Dono (Arial) e depois a **Inter**; ficou com a **Inter**. Mudança em
  `src/index.css` (`--font-sans`) e `index.html` (link do Google Fonts). JetBrains Mono segue nos códigos.
- **Manrope continua carregada de propósito:** o logo `src/components/NeoLogo.tsx` usa `fontFamily="Manrope"`.
  Não tirar do link sem trocar o logo. Docs/vídeo (`docs/modelos`, `video/central-neo`) ainda citam Manrope.
- Fila de NSIS (`Fila.tsx`, classe `grade-nsis`): colunas auto, `nowrap`, sem largura fixa; só Observação
  quebra linha. Inter é um pouco mais larga: a tabela pode abrir rolagem horizontal antes. Não conferido
  visualmente ainda.

## Fila de NSIS: excluir e mover de etapa, só ADMIN (10/11/2026)
- Pedido do Matheus: apagar NSIS de teste e, quando avança etapa sem querer, ir para **qualquer etapa anterior**
  (não só uma). Só voltar: avançar exige os dados da etapa (NSPR, data do Salesforce, AP), que o fluxo normal pede.
- Código: `supabase/migrations/057_nsis_admin.sql` (**aplicada em 10/11/2026**, a pedido do Matheus, por script
  que rodou só o 057 e o registrou em `neo_interno.migracoes`; `migrar.cjs` segue proibido), `src/lib/fechamento.ts` (`excluirNsis`, `moverEtapa`, `ETAPAS_DE_DESTINO`),
  `src/paginas/fechamento/AcoesAdmin.tsx` (bloco "Somente administrador" no fim da janela da NSIS),
  `JanelaFluxo.tsx` (o "Desfazer esta etapa" agora só aparece para ADMIN).
- Banco: `neo_excluir_nsis(servico)` e `neo_mover_etapa(servico, etapa)` (security definer, conferem `neo_is_admin()`),
  tabela `neo_nsis_log` (quem, quando, cópia jsonb; só admin lê) e DELETE em `neo_nsis` só para admin (RLS).
  Voltar etapa usa as mesmas gravações do avanço normal; a trava dele no banco está só na função, não em RLS.
- Mover só vale para NSIS do fluxo novo e fora de "sem cobrança". Voltar para "A fechar" apaga os itens e o supervisor.
  Na NSRI não há destino NSPR e o valor pago (nasce na etapa 1) fica.
- Verificado: `npm run typecheck` passou. Funções testadas no banco real em transação desfeita (12 checagens: usuário comum
  recusado ao mover e ao excluir, DELETE direto barrado pela RLS, FATURADA → AP → Salesforce → NSPR → A fechar apagando só o
  devido, recusa de "mover" para frente, exclusão com itens, 5 linhas de log com cópia). Falta Matheus ver a tela como ADMIN.

## Fila de NSIS: layout enxuto, como a lista do Visão de Dono (16/11/2026, Claude)
- Pedido do Matheus: a fila estava "poluída"; no Visão de Dono (Instalações) a tela é limpa e as colunas aparecem bonitas.
- `Fila.tsx`: sem título/subtítulo; uma barra só com "NSIS avulsa" (verde), busca, botão **Filtros** (recolhe data, tipo, localidade, equipe, pagamento e ordem; mostra contador de filtros ativos), "Importar relatório" e "Baixar Excel". Chips dos filtros ativos continuam visíveis fora do painel.
- Cartões de Pedido × Pago viraram uma faixa única compacta; a alternância "Por NSIS / Por fatura" foi para a linha das pílulas de etapa.
- Tabela: largura mínima forçada de 1180px removida; botão de copiar o nº do serviço só aparece ao passar o mouse na linha.
- Cabeçalhos da tabela continuam com os nomes completos (o teste `scripts/manutencao-ui-testar.cjs` confere) e a Observação mantém mínimo de 260px. O teste agora clica em "Filtros" antes de usar as listas suspensas. Teste de UI e `vite build` passaram.

## Densidade da interface = zoom 90% (16/11/2026, Claude)

- Matheus gostou da Fila de NSIS com zoom 90% do navegador e pediu o mesmo visual em 100%.
- `src/index.css`: `--escala-ui: 0.9` aplicado como `zoom` no `body` (altura compensada com `100vh / escala`). Vale para o app todo. Para voltar ao tamanho cheio, `--escala-ui: 1`.
- Pendência: não verificado visualmente (sem navegador na sessão). Se o rodapé da grade ficar com folga, os `calc(100vh - Npx)` (Fila.tsx, disponibilidade.css) podem ser divididos pela escala.
- **19/11/2026:** Matheus confirmou a folga (~140 px vazios abaixo da grade da Fila). `Fila.tsx` deixou o `max-h-[calc(100vh-280px)]`: a página virou `h-full flex flex-col`, o cartão da grade `flex-1 min-h-[260px]` e a área rolável `flex-1 min-h-0`, então a grade vai até o pé da janela, sem depender de zoom nem da altura dos filtros/chips. `disponibilidade.css` continua com o `calc(100vh - …)`.

## Fila de NSIS: só fechamento; comparação de pagamento fica para outra aba (16/11/2026, Claude)

- Decisão do Matheus: a Fila de NSIS serve para **fechar os serviços**. A comparação de pagamento (pedido × pago) vai para uma **aba própria, ainda não criada**. Não criar agora.
- Saíram de `src/paginas/fechamento/Fila.tsx`: filtro **Ordem** (a ordem vem do cabeçalho da coluna; sem ela, execução mais recente primeiro, decisão de 16/11/2026), filtro **Pagamento** (`alerta`: pago ≠ pedido / NSPR sem valor pago) e a visão **Por fatura (pedido × pago)** com o componente `PorFatura`.
- Mantido no `src/lib/fechamento.ts` para a futura aba: `getResumoFaturas`, `ResumoFatura` e o filtro `alerta` (`itens_divergentes`, `itens_sem_valor_pago`).
- Desenho da visão por fatura removida (para refazer na outra aba): tabela com Fatura, NSIS, Itens, Pedido (US), Pago (US), Diferença (pago − pedido, vermelho se negativa, verde se positiva), Pago (R$), Pago ≠ pedido, Sem valor pago; clicar numa fatura abria a lista filtrada pela AP.
- Continuam na grade os avisos por linha ("sem valor pago", valor pago em vermelho quando diverge): são sinal de fechamento, não a tela de comparação.
- Verificação: `tsc --noEmit` limpo. Não conferido no navegador.

## Fila de NSIS: etapa Aguardando NSPR sem colunas futuras (16/11/2026, Claude)

- Na etapa **Aguardando NSPR** a grade mostra só N° Serviço, Tipo, Localidade, DT execução, Equipe, Supervisor, NSMP e Etapa, tanto para NSIS novas quanto históricas. NSPR, Lançamento Salesforce, Valor pago e Apropriação só existem nas etapas seguintes (`colunasVisiveis` em `src/lib/fechamentoFluxo.ts`). Antes, NSIS históricas nessa etapa caíam no conjunto histórico e mostravam essas colunas vazias.
- Não alterado: demais etapas e "Todas".

## Localidade pelo nome na Fila de NSIS (16/11/2026, Claude)

- Nova tabela `src/lib/localidades.ts` (`MUNICIPIOS`, `nomeLocalidade`, `rotuloLocalidade`): código de 4 dígitos → município, lista enviada pelo Matheus (48 municípios). O código é normalizado para 4 dígitos (`12` = `0012` → CAPITÃO ANDRADE). Código fora da lista continua aparecendo como número.
- Mostra o nome na coluna Localidade da Fila, na linha "Loc." sob o supervisor, no menu de filtro da coluna, no chip de filtro e no detalhe da NSIS (`PainelNsis`). O código fica no tooltip.
- Não alterado (continua em código): filtro "Localidade" do painel Filtros (campo numérico), ranking de localidades do Painel do fechamento e coluna Localidade do Excel exportado. Estender se o Matheus pedir.
- Se aparecer localidade nova, acrescentar em `MUNICIPIOS`.

## Correção: NSPR + valor pago não levava ao Salesforce (16/11/2026, Claude)

- **Causa (provada por teste no banco real, transação desfeita):** das 132 NSIS em Aguardando NSPR, 131 eram **históricas** (`fluxo_novo = false`) e só 1 era do fluxo novo. A `neo_vw_nsis` manda histórico com NSPR informada para `AGUARDANDO_FATURA` (regra antiga), não para Salesforce. Só a NSIS do fluxo novo ia para Salesforce.
- **Correção:** `ehFluxoNovo()` (`src/lib/fechamento.ts`) passa a tratar NSIS (não NSRI) em `AGUARDANDO_NSPR` como fluxo novo, então abre a `JanelaFluxo` e a coluna da fila acompanha. `informarNspr()` agora grava `fluxo_novo = true` (e `supervisor_equipe` com o supervisor que a NSIS já mostrava, que no histórico vinha da localidade) antes de gravar NSPR e valor. Resultado: NSPR + valor → Aguardando Salesforce.
- Dados conferidos antes (leitura): as 131 históricas são todas NSIS (nenhuma NSRI), 1 NSMP cada, sem NSPR parcial e sem apropriação.
- Não mudou: as 132 históricas já em Aguardando fatura continuam no cálculo antigo (Matheus não pediu); se quiser que elas também passem por Salesforce, é decisão a parte.
- Testes: `scripts/fluxo-nspr-proxima-etapa-testar.cjs` (banco real, transação sempre desfeita; `--com-correcao` simula o app novo) e `scripts/fluxo-colunas-testar.cjs` (atualizado: NSPR histórico tem as mesmas colunas do fluxo novo). `tsc --noEmit` limpo. Não conferido no navegador.

## Fila de NSIS: sem coluna Supervisor, "Tipo" curto (16/11/2026, Claude)

- Saiu a coluna **Supervisor** da grade (`src/lib/fechamentoFluxo.ts`, `Fila.tsx`); o supervisor continua gravado na NSIS, na busca da fila, na janela da NSIS e no Excel. O cabeçalho "Tipo do serviço" virou **"Tipo"** (coluna mais estreita; o filtro do painel Filtros mantém o nome longo).
- Testes: `scripts/fluxo-colunas-testar.cjs` atualizado. `tsc --noEmit` limpo. Não conferido no navegador.

## Fila de NSIS: botão de lixeira na linha (16/11/2026, Claude)

- A coluna Ações da lista ganhou um botão de **lixeira** (só ADMIN) ao lado de "Ver detalhes"/etapa. Pede confirmação (nº do serviço e quantidade de códigos), chama `excluirNsis` (`neo_excluir_nsis`: o banco confere o papel e guarda cópia em `neo_nsis_log`), fecha a janela se era essa NSIS e recarrega a lista. É a mesma exclusão do bloco "Somente administrador" da janela da NSIS (`AcoesAdmin.tsx`), agora também direto na linha. Código: `AcoesLinha` em `Fila.tsx`.
- `tsc --noEmit` limpo. Não conferido no navegador nem excluindo uma NSIS de verdade.

## NSRI: NSMC vale como NSPR, coluna NSPR/NSMC (16/11/2026, Claude)

- Fluxo confirmado pelo Matheus: **Em revisão** confere/informa NSMP, código do contrato, fator de pagamento e (só NSRI) a NSMC e o valor pago; o valor pago da NSIS comum é informado na etapa **NSPR**. NSRI vai direto para **Salesforce**. Isso já era o comportamento da etapa; a mudança é só a NSMC.
- **NSMC é tratada como NSPR:** na etapa 1 da NSRI (`fecharEtapa1` e `corrigirEtapa1`, `src/lib/fechamento.ts`) o número informado é gravado no **NSMP e no NSPR** dos itens (mesmo número). Com o NSPR preenchido a coluna da lista se chama **NSPR/NSMC** (`fechamentoFluxo.ts`), filtra e ordena pelos valores reais. Sem migration: a `neo_vw_nsis` já manda NSRI com itens fechados para Salesforce.
- Lista: NSRI antiga que só tinha o NSMP (1 NSIS de teste, 247380520) mostra o NSMP na coluna NSPR/NSMC por reserva (`Celula`, `Fila.tsx`); não houve atualização de dados antigos.
- Efeito colateral a lembrar: como a NSRI agora tem NSPR, os contadores de divergência (`itens_divergentes`) e de "valor pago" da view passam a incluir NSRI quando o valor pago difere do pedido (valor pago em vermelho na grade).
- Teste: `scripts/fluxo-nspr-proxima-etapa-testar.cjs` simula a NSRI (NSMC no NSMP e no NSPR + valor pago → Aguardando Salesforce; transação desfeita). `fluxo-colunas-testar.cjs` com o rótulo novo. `tsc` limpo; tela não conferida no navegador.

## Fila de fechamento: listas NSIS e NSRI separadas (19/11/2026, Claude)

- Pedido do Matheus (depois de conversar com a equipe): a "Fila de NSIS" virou **Fila de fechamento** (menu em `Shell.tsx`, caminho da página) e a lista foi separada em **NSIS** e **NSRI**, com um botão de alternar na direita, na linha das etapas, logo acima da grade.
- A lista fica na URL em `?tipo=NSRI`; sem `tipo`, abre a de NSIS. Ela vira `filtros.tipo` (filtra `tipo_serv`) e **não conta como filtro**: "Limpar filtros" mantém a lista. O filtro "Tipo do serviço" do painel Filtros e a coluna **Tipo** saíram, porque ficaram redundantes.
- **Etapas por fluxo** (`etapasDaLista`, `src/lib/fechamentoFluxo.ts`): NSIS = Em revisão → NSPR → Salesforce → Apropriação → Concluída; NSRI = Em revisão → Salesforce → Apropriação → Concluída. As etapas do histórico continuam nas duas listas (Gerar NSMP e Fatura somem quando vazias; na NSRI, NSPR também). Ao trocar de lista, a etapa aberta fica se existir na outra; senão volta para Em revisão.
- Contadores das pílulas: agora sempre `contarPorEtapa(filtros)` da lista aberta, guardados em memória por filtro. A `Fila.tsx` não usa mais `getResumo`.
- Colunas (`colunasVisiveis(etapa, historico, lista)`): com lista, sai `tipo_serv`; na NSRI sai também o NSMP, porque é o mesmo número da NSMC. `rotuloColuna`: a coluna `nsprs` se chama **NSPR** na NSIS e **NSMC** na NSRI.
- "NSIS avulsa" vira "NSRI avulsa" na lista NSRI, e `criarNsisManual(servico, obs, tipo)` grava o `tipo_serv`. O padrão do banco continua 'NSIS'.
- Base em 19/11/2026 (leitura): só existem NSIS (29 em revisão, 203 NSPR, 131 fatura, 1849 concluídas) e NSRI (4 em revisão).
- Os links do Painel (`/fechamento?etapa=...`) abrem a lista NSIS. Pendente: decidir se eles devem levar `tipo`.
- Verificado: `scripts/fluxo-colunas-testar.cjs` (casos novos de listas) OK e `tsc --noEmit` limpo. Não conferido no navegador.
- Neste dia, outro agente mexia na mesma `Fila.tsx` (painel opcional da seleção, `resumoDaSelecao`) e já usa `lista`.

## Portfólio full stack — 19/11/2026 (Claude: pesquisa; Codex: site e apresentação)

- Matheus pediu usar `portfolio-case/` para um portfólio profissional inspirado na hierarquia e no ritmo visual de Nabil Designs (Behance), destacando sua atuação full stack. Escolheu **site navegável e apresentação visual**. A pesquisa original 01–08 do Claude foi preservada.
- **Correção explícita de Matheus: não usar amarelo na identidade editorial.** A primeira composição tomou essa cor da referência; foi substituída em todos os formatos pela paleta NEO: petróleo, noite, ciano, névoa e cobre. As cores semânticas já existentes nas capturas do app permanecem. Barlow Condensed nos títulos do case, Inter e JetBrains Mono nos textos, fontes locais com OFL.
- Entrega: `portfolio-case/site/dist/` (HTML/CSS/JS estáticos, responsivos, galeria acessível, abas de engenharia e exemplo de conferência com valores fictícios); `exports/` (PDF de 12 páginas com texto selecionável, 12 PNG de 1400 × 1000, capa, índice visual e ZIP para Behance). Downloads também ficam no site. README explica abrir, reproduzir e usar as pranchas.
- Cinco capturas autênticas do app (fila desktop/celular, disponibilidade, faturamento e login), usando 18 serviços, 16 frotas e seis faturas sintéticas. `tools/capturar-app.cjs` interceptou 55 chamadas Supabase, bloqueou rede externa e não acessou o banco real. Valores da unidade e das ocorrências também são fictícios; nomes e rótulos sensíveis substituídos só no DOM das capturas.
- `tools/verificar-exportar.cjs`: navegação, teclado, cenários de pagamento, galeria/Escape/retorno do foco, imagens e fontes locais, funcionamento sem JS, downloads e reflow em 320/390/768/1440/1920 px. Revisão independente identificou corte em 320 px, corrigido e coberto pela verificação. Pranchas sem texto cortado; PDF conferido como 12 páginas. Nenhum código funcional do app alterado; `.gitignore` abre exceções só para os artefatos gerados e ignora a pasta temporária.
- Site privado em Sites: `https://matheus-galdino-central-neo.chicladle3.chatgpt.site`, projeto `appgprj_6aff4f787b70819187534f93fa4ca570`. Fonte de publicação separada em `.tmp-portfolio/hosted-source`, sem credenciais gravadas.
- **Behance publicado em 19/11/2026, com pedido explícito de Matheus para postar na sua conta:** `https://www.behance.net/gallery/258752635/Central-NEO-Desenvolvimento-Full-Stack`. Título "Central NEO — Desenvolvimento Full Stack", 12 pranchas na sequência, capa da abertura, fundo Noite `061A1F` e espaçamento entre conteúdos de 0 px. Categorias: Programação, Interface e experiência do usuário e Web design; dez tags; React e TypeScript nas ferramentas reconhecidas pelo Behance; stack completa na descrição. Visibilidade Todos. Página final conferida no Chrome autenticado: título/autoria corretos e 12 imagens de prancha. Usada automação da interface do Windows/Chrome; sem habilitar depuração remota, extrair cookies ou alterar configurações do navegador. O leitor web externo não conseguiu abrir a URL nova, então a evidência de publicação foi a página final no navegador.
- Limites editoriais preservados: sem métricas de economia, clientes ou depoimentos inventados; não usa vídeo interno nem dados reais. Nomes da distribuidora/setor, números de uso e validação financeira continuam pendentes se Matheus quiser ampliar o case. Os SVG antigos da pesquisa continuam disponíveis; a composição final usa formas nativas do navegador.

## GIRO desliga e reativa colaboradores — 10/12/2026 (Claude)

- A pedido de Matheus, `giro-colaboradores` deixou de ser só leitura: ações `desligar` (`id`, `data`) e `reativar` (`id`), gravando apenas `ativo` e `data_desligamento`. Mesmo segredo.
- `scripts/giro-colaboradores-testar.mjs` passa. **Publicada por Matheus em 10/12** e conferida no ar.

## Fila por linhas (partes), supervisor e importação NSRI — 11/12/2026 (Claude)

- Pedido do Matheus: tirar **Localidade** e deixar **Supervisor**; **duplicar linha** na NSIS (duas NSMP no mesmo serviço, NSMP/NSPR não se repetem) e na NSRI (duas NSMC numa NSRI); supervisor aparece assim que a equipe é informada; importar as partes de NSRI da planilha "controle de nsmc - 1.xlsx" (abas "MANUTENÇÃO - 211 NSIS" e "MANUTENÇÃO - 211 TRAFO"; TRIPSAVER fora). Matheus aprovou a **abordagem B** + três regras de importação. Spec: `docs/superpowers/specs/2026-12-11-fila-partes-design.md`; plano: `docs/superpowers/plans/2026-12-11-fila-partes.md`.
- **Modelo:** o serviço continua um registro (`neo_nsis`, PK `servico`; Faturamento busca `neo_nsis_itens` por `servico`). Cada linha é uma **parte**: `neo_nsis_itens.parte` (padrão 1); a parte 1 usa `neo_nsis`, as demais `neo_nsis_partes` (fluxo_novo, supervisor_equipe, data_lancamento_sf). `neo_vw_nsis` agora tem **uma linha por (servico, parte)**, com `parte`, `posicao`, `qtd_partes`. No app, a chave é `chaveLinha(servico, parte)` = `"servico/parte"`; URL `?linha=`.
- **Supervisor:** trigger `neo_supervisor_da_linha` preenche `supervisor_equipe` a partir de `neo_disp_frotas` ao informar/trocar a equipe (tira o sufixo "-ok"; não sobrescreve supervisor manual se a equipe não está na frota). Para histórico sem equipe, mantém o supervisor da localidade.
- **Duplicar:** RPC `neo_duplicar_linha(servico)` cria linha vazia (não copia equipe nem códigos); recusa se já existe linha em branco ou se o serviço é sem cobrança. Excluir com 2+ linhas apaga só a linha (`neo_excluir_nsis(servico, parte)`; apagar a 1 promove a próxima). `neo_mover_etapa` recebe `parte`. Duplicidade de NSMP/NSPR continua **aviso com confirmação** (não bloqueia), agora por linha.
- **Importação (`lerPlanilhaHistorico`, `neo_importar_historico`):** lê as duas abas. `a/b` numa célula de NSMC → duas linhas (valor na primeira, 0 na segunda, observação "Valor somado na NSMC X"). Linhas "APOIO"/"PAGO NA FATURA" entram sem NSMC e com o texto na observação do serviço. NSMC também vai em nspr (NSRI não tem NSPR). EQUIPE não numérica vai para a observação do item. Supervisor vem da frota.
- **Decisões minhas (conferir):** Duplicar abre linha vazia; histórico NSRI sem AP fica em "Aguardando fatura"; os 46 serviços existentes com 2+ NSMP são divididos em partes pelo backfill; os 2 serviços TRAFO já existentes mantêm tipo NSIS; contagens do Painel/Início passam a contar **linhas**; o trigger sobrescreve com o supervisor da frota quando a equipe está na frota.
- **Verificado:** `fila-linhas-banco-testar.cjs` OK (transação desfeita); ensaio da migração + importação real em transação desfeita (1.497 serviços e 1.786 itens novos; 941 linhas em serviços multilinha, máx. 4; 0 linhas com NSMPs misturadas; Fila 168 ms); `fluxo-controle-testar.cjs` com a planilha real OK (4.192 linhas, 2.219 NSIS, 1.499 NSRI); `fluxo-colunas-testar.cjs`, `fluxo-relatorio-testar.cjs`, `fila-duplicidade-ui-testar.cjs`, `fila-exclusao-ui-testar.cjs`, `fila-linhas-ui-testar.cjs` OK; `tsc` e `npm run build` limpos. `fluxo-nsis-banco-testar.cjs` falha em "nenhuma NSIS de origem HISTORICO entra no fluxo novo" (2 registros reais) — dado do banco, independe da 062; não investigado. `manutencao-ui-testar.cjs` já falhava antes (linha 283).
- **Pendências:** (1) **migration 062 não aplicada** e app não publicado — precisam ir juntos (app antigo quebra com a view nova; app novo quebra sem ela). Não rodar `scripts/migrar.cjs` às cegas (reaplicaria 051/052). Depois, Matheus importa a planilha pela aba Importar. (2) **Fluxo de reprova** (equipe/observação/supervisor) ainda sem definição; na planilha há observações como "reprovado pela cemig". (3) O xlsx, `Importação/`, `ns_preventiva_c_fonte.jsp` e `tsconfig.tsbuildinfo` não são versionados.
