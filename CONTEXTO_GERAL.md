# Contexto Geral — Central NEO

> **Atualizado em:** 2026-11-06
> Ponto de entrada para quem (pessoa ou IA) for trabalhar na Central NEO.
> Continuidade entre Codex e Claude: leia também `MEMORIA_COMPARTILHADA.md`.

## 1. O que é

Central do **NEO (Núcleo de Eficiência Operacional)**, irmã da Central NEC. Responsabilidades do NEO:

| Frente | Situação |
|---|---|
| Controle de medidores (TraceOne) | ✅ no MVP (na NEO, só a Lista de Medidores, dentro de Ferramentas) |
| Ferramentas: Cálculo de KM pelos PDFs de Percursos do rastreador | ✅ desde 05/11/2026 |
| Manutenção (antigo Fechamento de Notas: controle de NSMC, aba "211 NSIS") | ✅ no MVP |
| Faturamento | faturas, painel, conferência, importação, contrato e documentação implementados |
| Disponibilidade da frota: conferência diária e custo de equipe parada | publicada em 06/11/2026, migrations 054 e 055 aplicadas (§9) |
| Notas de ouvidoria | em breve |
| Conciliação: o que foi enviado para pagamento × o que a CEMIG pagou | em breve (o fechamento já traz o comparativo por fatura) |

## 2. Arquitetura

- **Frontend:** React 19 + Vite 6 + TypeScript + Tailwind v4 + React Router 6.
- **Backend principal: projeto Supabase `central-neo`** (`dxcxoimvweeggrvtbmxb`, sa-east-1). Nele ficam login (`auth.users`), cadastro único de colaboradores, acessos, fechamento, contrato e painel. Migração feita em 2026-10-20.
- **TraceOne emprestado** (`ctlaygzndbaojxpwqsco`): só para os medidores. O app abre uma segunda sessão lá com o mesmo e-mail e senha (`lib/auth.ts`, cliente `supabaseTraceone`), porque a RLS dos medidores depende do papel do usuário no TraceOne (`profiles.role`). Se a senha de lá for diferente, a tela "Conectar ao TraceOne" pede uma vez.
- O TraceOne web (Next.js) **continua no ar** em paralelo. As telas de medidores da NEO foram copiadas de `../traceone/frontend` e adaptadas.
- **Objetivo:** a Central NEO é o login único de todos os sistemas (TraceOne, Central NEC, Warefly). Por enquanto só a NEO usa esse login; ligar os outros sistemas é a próxima etapa.

### Pastas

```
src/
  lib/            supabase.ts       dois clientes: supabase (NEO) e supabaseTraceone (medidores)
                  api.ts, permissions.ts, planilhaLucas.ts  ← copiados do TraceOne (api.ts usa supabaseTraceone)
                  auth.ts           login NEO + conexão TraceOne, sair, trocar senha (sincroniza as duas)
                  navegacao.ts      ponte useRouter/usePathname (Next) → React Router
                  neo.ts            acesso por módulo (neo_acessos) e logins (Edge Function admin-usuarios)
                  colaboradores.ts  cadastro único de pessoas (CPF, matrículas…)
                  fechamento.ts     consultas/edição do fechamento de NSIS
                  fechamentoPlanilhas.ts  leitura do relatório GDIS e da planilha de controle (puro, testável)
                  fechamentoFormato.ts    lerNumero / normalizarAP (sem dependências)
                  calculoKm.ts      leitura do relatório de Percursos e cálculo dos km (puro, testável em Node)
                  calculoKmPdf.ts   extrai os textos do PDF com pdf.js (pdfjs-dist, carregado só nessa tela)
  contexto/Sessao.tsx  sessão NEO + cadastro + acesso NEO + conexão/perfil TraceOne
  components/     Shell (layout), NeoLogo, fechamento/EtapaChip + copiados do TraceOne (charts, Pagination…)
  paginas/        Login, ResetSenha, Inicio, Acessos (logins e acessos), Colaboradores
  paginas/traceone/   Lista (única tela ligada desde 05/11/2026); Lancamento, Importacao, Conferencia,
                      Conferencia45 e Backup continuam no disco, mas sem rota nem menu  ← portados
  paginas/ferramentas/ CalculoKm (/ferramentas/calculo-km)
                      ConectarTraceone (pede a senha do TraceOne se a conexão automática falhar)
  paginas/fechamento/ Fila, PainelNsis, Importar, TabelaValores, Painel
supabase/migrations/       001–012 do banco central-neo (aplicar com `node scripts/migrar.cjs`)
supabase/functions/        admin-usuarios (criar login, redefinir senha, bloquear; só ADMIN NEO)
                           giro-colaboradores (integração com o GIRO: lista as colunas do contrato e desliga/reativa (só `ativo` e `data_desligamento`), protegida por segredo GIRO_INTEGRACAO_SEGREDO)
supabase/legado-traceone/  migrations antigas aplicadas no TraceOne (objetos neo_* de lá; podem ser removidos)
scripts/                   migrar.cjs, copiar-do-traceone.cjs (cópia única de 2026-10-20)
```

### Ao portar mudanças do TraceOne

As telas de `paginas/traceone/` são cópias. Se uma tela mudar no TraceOne, copie o arquivo de novo e reaplique:
imports `../../lib` → `@/lib`, `next/navigation` → `@/lib/navegacao`, rotas `/dashboard/*` → `/traceone/*`,
cores `bg-[#1e3a5f]` → `bg-sinal`. Os tokens de cor (`tinta`, `sinal`, `nevoa`, `linha`, `aco`…) têm **os mesmos nomes** do TraceOne e outros valores. Por isso o visual muda sem reescrever as telas.

## 3. Acesso

- **Login:** `auth.users` do central-neo. Os 7 usuários do TraceOne (sem as contas de serviço) foram copiados com o mesmo id e a mesma senha (hash bcrypt).
- **Colaboradores** (`colaboradores`): cadastro único de pessoas, com nome, CPF (só números, validado), matrícula CEMIG (ex.: `e272662`), matrícula Engelmig, e-mail, telefone, cargo, equipe, base, supervisor, GC, GO, admissão, desligamento e ativo.
  - `usuario_id` liga a pessoa ao login.
  - Carga inicial: os 248 colaboradores do TraceOne (a matrícula de lá é a CEMIG) e um cadastro para cada login.
  - RLS: o ADMIN NEO lê e edita tudo; cada um lê só o próprio cadastro.
- Entra na NEO quem tem linha ativa em `neo_acessos` (`papel` ADMIN/USUARIO, `modulos` ⊂ {`traceone`, `fechamento`}). ADMIN vê tudo.
- **Logins e acessos** (ADMIN NEO): cria login, redefine senha, bloqueia e escolhe os módulos. Criar login e trocar senha passam pela Edge Function `admin-usuarios`, que confere `neo_is_admin()` e usa a service_role.
- A troca da própria senha (menu) muda na NEO e, se o TraceOne estiver conectado, lá também, para as duas continuarem iguais.
- **Grupo Ferramentas (05/11/2026, pedido do Matheus):** substituiu o grupo "TraceOne · Medidores". Tem a **Lista de Medidores** (`/traceone`, só para quem tem o módulo `traceone`) e o **Cálculo de KM** (`/ferramentas/calculo-km`, para todo acesso ativo na NEO, porque não grava nada). Lançamento, Importar, Conferências e Backup do TraceOne saíram do menu e das rotas da NEO para todos, inclusive ADMIN; seguem no TraceOne web.
- As permissões das telas de medidores continuam vindo de `profiles.role` (RLS do TraceOne). Despachante só vê a lista, e Backup é só para ADMIN do TraceOne.
- Primeiro admin: `matheus.galdino@engelmig.com.br`.

## 4. Manutenção (Fechamento de NSIS)

Na tela o módulo se chama **Manutenção** desde 26/10/2026; URLs, tabelas e arquivos mantêm o nome `fechamento`.

### O processo (como era na planilha)
1. O GDIS gera o relatório **"Serviços Executados - Completo"**. Interessa só **Resp. = CONTRATADA ou MULTIFUNCIONAL** (desde 09/11/2026). Desde a migration 008 entram todos os tipos (NSIS, NSRI, MULTIFUNCIONAL…), e o **Tipo de Serv.** fica em `neo_nsis.tipo_serv`.
2. O rapaz do fechamento lê a **Observação** (o que a equipe fez) e decide o que cobrar. Pode ser mais de um item por NSIS, cada um com um valor em **US**, conforme o contrato CEMIG.
3. Gera a **NSMP** (pedido de pagamento) no sistema da CEMIG.
4. A CEMIG devolve a **NSPR** (confirmação) e o **valor final** pago.
5. O pagamento aparece numa fatura: **APROPRIAÇÃO/FATURA** (ex.: `AP 83809`).

### Modelo
- `neo_nsis`: uma linha por NSIS, com os campos do relatório. Localidade = 4 primeiros dígitos da Referência, e DT EXECUÇÃO = Término. Também guarda `sem_cobranca` + `motivo_sem_cobranca` e a `origem` (RELATORIO, HISTORICO ou MANUAL).
- `neo_nsis_itens`: cada cobrança (descrição, código, equipe, valor_inicial, us_adicional, nsmp, nspr, valor_final, fatura) e a **parte** (linha) a que pertence. Um serviço pode ter várias linhas, cada uma com NSMP/NSMC, equipe, supervisor e etapa próprios: a parte 1 vive em `neo_nsis`; as demais em `neo_nsis_partes` (migration 062). `neo_vw_nsis` traz uma linha por (servico, parte); `chaveLinha(servico, parte)` identifica a linha no app.
- `neo_localidade_supervisor`: localidade (4 dígitos) → município, posto e supervisor (Posto 1 Pedro, 2 Elton, 3 Vinicius, 4 Victor; carga na migration 009). Não tem tela: mudanças vão por migration. A view traz `supervisor` no fim. NSIS sem localidade (as do histórico) ficam sem supervisor.
- `neo_vw_nsis` (security_invoker): calcula a **etapa** a partir dos itens. Duas regras (migration 056, `neo_nsis.fluxo_novo`):
  - **Fluxo novo** (`fluxo_novo = true`, NSIS que entram a partir de 09/11/2026): `A_FECHAR → AGUARDANDO_NSPR → AGUARDANDO_SALESFORCE → AGUARDANDO_APROPRIACAO → FATURADA` (rótulo "Concluída"). Códigos, equipe e NSMP entram juntos na etapa 1; cada NSIS tem 1 NSMP e 1 NSPR. A NSRI informa NSMC e valor pago na etapa 1 e pula a NSPR. A data do Salesforce é uma por NSIS (`neo_nsis.data_lancamento_sf`). O supervisor vem da equipe (`neo_nsis.supervisor_equipe`, de `neo_disp_frotas` por `neo_supervisor_da_equipe()`, ou digitado à mão).
  - **Histórico** (`fluxo_novo = false`): `A_FECHAR → AGUARDANDO_NSMP → AGUARDANDO_NSPR → AGUARDANDO_FATURA → FATURADA`, como sempre.
  - Ambas podem ir para `SEM_COBRANCA`.
- Alertas: **divergente** = tem NSPR e valor pago ≠ pedido. **Sem valor pago** = tem NSPR, mas o valor final está vazio (comum no histórico). O "pago − pedido" só compara itens com os dois valores.
- RPCs: `neo_importar_nsis` (upsert do relatório, nunca mexe em itens), `neo_importar_historico` (planilha de controle, idempotente por serviço + NSMP), `neo_resumo_fechamento`, `neo_resumo_faturas`, `neo_listar_usuarios`.
- RLS: `neo_tem_modulo('fechamento')`.

### Telas
- **Fila de NSIS** (`/fechamento`): etapas com contagem, busca (serviço/NSMP/NSPR/AP/equipe/texto), localidade, alertas, visão **por fatura** (pedido × pago) e exportação Excel no formato da planilha. Ao clicar numa NSIS abre uma janela no meio da tela (`JanelaModal`, a mesma da Conferência) com o que foi feito, os detalhes da execução e os lançamentos. Um lançamento reúne os códigos da mesma NSMP, com uma NSPR, um valor pago total e uma AP (regras em `lib/fechamentoCobranca.ts`). Cada etapa é preenchida com um Enter e vale para todos os códigos do lançamento.
- **Importar** (`/fechamento/importar`): relatório semanal do GDIS e planilha de controle (carga única do histórico).

### Tabela de valores (contrato CEMIG, Anexo VI, Tabela 03)
- Só a **Tabela 03** (manutenção em linha morta, códigos 703994–704148, 155 itens) é usada no fechamento. Fica em `neo_contrato_itens` (migration 004).
- **Contrato correto (Matheus, 30/10/2026): `Comparação de fatura/ANEXO VI-TABELAS_abril24.pdf`** (71 páginas, Tabelas 01–20). Difere do "CONSTRUREDE ATUALIZADA" só nas Tabelas 01/02 (construção, não usadas) e no **704128** da Tabela 03: 0,0158 no contrato (`fator_original`, migration 049) × 0,0669 na Tabela CEMIG/Contratão (`fator_us`). Tabelas 11, 12 e 14 iguais às do banco. O **1º Termo Aditivo** (30/03/2026, `ADITIVO_CT_NOVOS_CODIGOS.pdf`) inclui 7.18, 7.19 e 7.20 na Tabela 11 (migration 050).
- `fator_original` = valor publicado; `fator_us` = valor em vigor. Acertos são feitos na tela **Tabela de valores** (`/fechamento/tabela`), só por ADMIN NEO, sempre com motivo. Cada acerto vai para `neo_contrato_historico` (trigger + RPC `neo_acertar_fator`). Também dá para desativar um código ou criar um código fora da tabela.
- Na janela da NSIS, "O que deve ser cobrado?" aceita vários códigos no mesmo lançamento (busca por número ou palavra) e grava todos de uma vez. Valor = fator do código × quantidade × fator pago: 1,0 urbano e CSC, 1,2 rural ou COD, 1,4 rural e COD (`neo_nsis_itens.fator`, migration 053; abre pela zona U/R do relatório e o COD é ajustado à mão). Se o código for uma instalação com retirada correspondente, "Foi substituição" inclui a retirada na lista (nota 2 da tabela). Ainda dá para incluir item sem código, que não leva fator. O valor pago é informado no total da NSMP e dividido entre os códigos na proporção do pedido.
- O item guarda `fator_unitario` (valor do código na hora do pedido): **acertar um código não muda itens já lançados**.

### Valor em reais (apostilamento) e Painel
- O contrato paga em US. O valor da US em R$ fica em `neo_valor_us` (uma linha por início de vigência), mantido pelo ADMIN NEO na tela **Tabela de valores** (todos veem; só o ADMIN NEO altera). Carga inicial: R$ 2.880,23 de 24/05/2025 a 23/05/2026 e R$ 2.964,33 a partir de 24/05/2026. O início em 24/05/2025 é uma suposição de reajuste anual e ainda precisa ser confirmado.
- **R$ do item = round(US × valor da US vigente na data de execução (Término), 2)**. O cálculo é feito na consulta (`neo_vw_itens`, colunas novas no fim de `neo_vw_nsis`), então corrigir um valor da US corrige tudo. NSIS sem data ou executada antes da primeira vigência fica sem R$.
- **Painel** (`/fechamento/painel`, RPC `neo_painel_fechamento(inicio, fim)`): período pela data de execução (atalhos 12 meses/ano/tudo ou campos de/até, na URL `periodo`, `de`, `ate`), alternância R$/US, cartões (executadas, pedido, pago, aguardando), gráfico mensal Contrato 2026 × Tabela CEMIG × Pago (clique leva à fila filtrada pelo mês), etapas do período, pendências por idade (foto de hoje) e rankings. **O que mais pedimos** só conta itens lançados por código em "O que deve ser cobrado?" (migration 011; o histórico, sem código, fica fora). Clicar num serviço, equipe ou localidade abre a fila filtrada (`codigo`, `equipe`, `loc`) no mesmo período. **Apropriações** (migration 012, RPC `neo_painel_apropriacoes`): as 10 APs com mais valor pago entre as NSIS executadas no período; o clique abre a fila buscando a AP.
- **Contrato 2026 × Tabela CEMIG × Pago** (Painel, migration 010, RPC `neo_painel_contratos`): a CEMIG paga pela aba "Fechamento - NSIS" da planilha "Contratão 2024 (Utilizado CEMIG)". Em 2026-10-21 ela foi comparada código a código com o Anexo VI (Tabela 03): mesmos 155 códigos e valores, rural = +20%. As diferenças entre os dois entram como **acertos** na Tabela de valores: `fator_original` = Contrato 2026 e `fator_us` = Tabela CEMIG. Por item: Contrato 2026 = fator_original × qtd × fator pago (`neo_vw_itens.valor_contrato`; antes da migration 053, × 1,2 se rural); Tabela CEMIG = valor_inicial (pedido); Pago = valor_final. Base comparável = itens com código e já pagos (NSPR + valor). Os itens do histórico não têm código e ficam fora. A aba "Planilha3" (CONTRATAO 2024, códigos 700xxx LV) ainda não é usada.
- **Fila**: colunas na ordem N° Serviço · Tipo do serviço · NSMP · Equipe · Supervisor (da frota, assim que a equipe é informada; a coluna Localidade saiu em 12/2026) · NSPR/NSMC · DT execução · Lançamento Salesforce (US pedida) · Pago · Apropriação · Observação · Etapa. Tempo de deslocamento e de execução não aparecem mais (continuam guardados). Os filtros ficam na URL (`q`, `loc`, `equipe`, `tipo`, `codigo`, `de`, `ate`, `alerta`, `ordem`). `codigo` filtra pela coluna `codigos` de `neo_vw_nsis` (códigos da Tabela 03 dos itens). A data de execução vai de/até, com atalhos, e as contagens por etapa seguem os filtros. NSMP e NSPR têm colunas próprias.

### Pendente
- A aba "211 TRAFO" (NSRI) passou a ser importada em 12/2026; "211 TRIPSAVER" segue fora. O modelo (`neo_nsis` + itens) serve de base para elas.
- **Lembrete (2026-10-22):** os cards Contrato 2026 × Tabela CEMIG × Pago ficam em 0 porque só somam itens lançados por código e já pagos, e o histórico não tem código. O Matheus vai resolver com a sincronização com o GDIS, que deve deixar o valor mais próximo do real.

## 5. Identidade visual

Conceito **"o círculo que fecha"**: um anel aberto (a nota pendente) com um ponto preenchendo a abertura (o pagamento que fecha a conta). O símbolo é o "O" de NEO (`components/NeoLogo.tsx`, `public/favicon.svg`).

| Token | Hex | Uso |
|---|---|---|
| `sinal` (Petróleo) | `#0B7285` | ação principal, ativo |
| `sinal-claro` | `#3BC9DB` | ponto da marca sobre fundo escuro |
| `noite` | `#061A1F` | barra lateral, login |
| `tinta` | `#0B1F24` | texto |
| `nevoa` / `linha` / `aco` | `#F4F7F8` / `#DDE6E8` / `#586E74` | fundo / bordas / texto secundário |
| `cobre` | `#D9822B` | valores em US, divergências |

Etapas: a fechar (petróleo), NSMP (âmbar), NSPR (violeta), fatura (azul), faturada (verde), sem cobrança (cinza).
Fontes: **Inter** (interface; trocada da Manrope em 10/11/2026, a Manrope segue carregada só para o logo `NeoLogo`) e **JetBrains Mono** (números de serviço, NSMP, NSPR, AP, serial, matrícula).

## 6. Rodar e publicar

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck
npm run build
```
`.env` (modelo em `.env.example`), com dois projetos Supabase:
- **CENTRAL-NEO (principal)**, ref `dxcxoimvweeggrvtbmxb`, sa-east-1:
  - frontend: `VITE_NEO_SUPABASE_URL`, `VITE_NEO_SUPABASE_ANON_KEY` (ou `_PUBLISHABLE_KEY`);
  - só para scripts: `NEO_SUPABASE_SERVICE_ROLE_KEY`, `NEO_DB_PASSWORD`, `NEO_DATABASE_URL` (pooler `aws-1-sa-east-1`, porta 5432 = sessão, 6543 = transação).
  - Banco principal em uso; login, colaboradores, acessos e fechamento migrados em 2026-10-20.
- **TRACEONE (emprestado, medidores)**, ref `ctlaygzndbaojxpwqsco`: `VITE_TRACEONE_SUPABASE_URL`, `VITE_TRACEONE_SUPABASE_ANON_KEY`. Usado somente para medidores, com sessão própria (`src/lib/supabase.ts`).
- `VITE_TRACEONE_URL`: URL do TraceOne web, usada nos botões que abrem telas de lá.

Só variáveis `VITE_` vão para o navegador. Service_role e senha do banco nunca levam esse prefixo.

Migrations do banco central-neo: `node scripts/migrar.cjs` (usa `NEO_DATABASE_URL`; `--testar` roda e desfaz). 001–009 aplicadas em 2026-10-20 010 em 2026-10-21 011 e 012 em 2026-10-22.
Edge Function: `supabase functions deploy admin-usuarios --project-ref dxcxoimvweeggrvtbmxb --use-api`.
Edge Function giro-colaboradores: `supabase functions deploy giro-colaboradores --project-ref dxcxoimvweeggrvtbmxb --use-api --no-verify-jwt` (a flag é obrigatória: o GIRO chama só com o cabeçalho `x-giro-segredo`, sem JWT; sem ela o Supabase responde 401 a toda chamada. A proteção é o segredo, conferido em tempo constante) (precisa do segredo `GIRO_INTEGRACAO_SEGREDO` nas secrets da função; o mesmo valor vai em `NEO_INTEGRACAO_SEGREDO` no GIRO). Teste puro: `node --experimental-strip-types scripts/giro-colaboradores-testar.mjs`.
No painel do Supabase (central-neo), em Authentication → URL Configuration, cadastre a URL publicada da NEO em Site URL e em Redirect URLs. Sem isso, o link de "Esqueci minha senha" não volta para `/reset-senha`.

A NEO não acessa o GDIS diretamente, então não precisa de VPN.

## 7. Faturamento

Implementado em 23/10/2026. Compara créditos e glosas da CEMIG com as Tabelas 11 (código de fechamento) e 12 (RC por atendimento), sem compartilhar tabelas do Fechamento. Banco CENTRAL-NEO, objetos `neo_fat_*`, migrations 013–027 aplicadas após teste com rollback. Entrega inicial reprovada; as revisões posteriores corrigem as regras descritas abaixo, mas não substituem a validação de negócio por Matheus.

- Rotas (26/10/2026): `/faturamento` (faturas), `/faturamento/painel` (`/resumo` redireciona), `/faturamento/conferencia`, `/faturamento/importar`, `/faturamento/tabelas`, `/faturamento/documentacao/<página>`. Migrations até a 037; `supabase/` fica fora do Git. Acesso via módulo `faturamento`; contrato editável por ADMIN com motivo e histórico.
- Leitura pura: `src/lib/faturamentoPlanilhas.ts`. Dados originais são preservados em JSON; importação em lotes publica a fatura numa transação, mantendo conferências em tabela separada. Identificador estável: `idapropriacaotemposervico`. Alteração dos dados, equipe/frota, fatores, devido ou situação calculada invalida a conferência anterior; ela permanece registrada para consulta. `neo_fat_conferencias.contexto` guarda o contexto da revisão; revisões anteriores à migration 027 são reabertas para contemplar a mudança da regra de RC.
- Tabela 12 tem precedência sobre 11, **exceto** na transposição obrigatória das notas 2–3: se há um único código remunerável da lista contratual, com eventuais códigos informativos de fator zero, o RC é descartado e vale a Tabela 11. A lista configurável fica em `neo_fat_rc_transposicao`. RC não transposto é pago uma vez por atendimento (`fatura + numserv`), mesmo com vários códigos/linhas. O devido fica na primeira linha por `id` para totalização; o detalhe mostra o valor do serviço e `REVISAR_RC_MULTILINHA` quando o líquido fecha mas as linhas não. Comparação dos dois fatores CSC/COD, seis casas, tolerância 0,000001. Tabela 11 usa FATOR RURAL/MOTO por código (`neo_fat_contrato.rural/moto`); RC e códigos Moto 0,7 usam configuração `neo_fat_config`, inclusive o rural de Moto 0,9 provisório. Regras em `neo_fat_base`/`neo_fat_calculo`.
- Importação exige **Fatura Resumida** e **Fatura Completa**. `US_Servico.numserv → Serviço.numserv → Serviço.veiculo → US_Turma.numvei`; `Serviço.ident_turma` desempata veículos que mudam de tipo, conferindo também a frota. Tipos D/M/U/Q = Multifuncional/Moto/Umpla/Quarteto. RPCs `neo_fat_iniciar_completa` e `neo_fat_finalizar_completa` publicam valores/vínculos juntos. Nome da Completa é guardado; período vem de Apropriação. Faltantes/ambíguos seguem sem equipe confirmada; coincidência exclusiva com moto gera `MOTO_PROVAVEL`. RC multilinha respeita equipe na comparação agregada.
- Despacho e área (27/10/2026, migration 039): COD quando o `tipo_serv` está em `neo_fat_despacho_cod`, senão CSC (sem escolha pelo valor que coincide); área pela `cod_tip_area` da aba Serviço (U urbano, R/S rural), quantidade ainda em K + M. Homem-hora (1.62, 1.73, 5.63, 5.64): horas `dh_terreal − dh_aciona` por minuto × Tabela 14 (`neo_fat_prontidao`, pela equipe) × (1 + 0,2 COD + 0,2 rural); o 1.62 paga sempre × 1,0 (051, `homem_hora_adicional`). Glosa = contrato com justificativa de reincidência vai para A_CONFERIR, motivo `GLOSA_REINCIDENCIA` (051). `neo_fat_base` traz `despacho`, `area`, `horas`, `us_hora`, `multiplicador` e deixa nulo o devido do despacho não usado. RC com código de homem-hora (migration 040) não paga o RC por atendimento: cada linha vale o seu código. Código 0.06 (041) vale 0 e zera o serviço. `neo_fat_servicos_lista.fator_12` sinaliza possível fator errado com o texto do caso: × ou ÷ 1,2 / 1,4 / 1,44, troca 1,2 ↔ 1,4 ou × 0,8 (043; filtro `fator_12`).
- L/N/O são armazenadas sem cálculo (exceto a coluna O do homem-hora, desde 27/10/2026). Glosa positiva tratada como estorno. Ajustes de `Debito_Credito` mostrados separadamente. Fatores são validados por texto e posição nas células do PDF, independentemente do valor pago. São 215 códigos numéricos carregados, quatro pendentes da NOTA 10. A migration 020 complementou 99 fatores originais ausentes com histórico; acertos existentes foram preservados. Códigos sem fator calculável geram `CODIGO_FORA_CONTRATO`.
- Fatura 9844 após leitura integral dos PDFs: 27.389 linhas e 21.910 serviços; 24.785 OK, 642 DIVERGENTE, zero MOTO_PROVAVEL, 652 sem fator e 1.310 para revisar RC multilinha. Crédito 917,112183 US, débito 21,226389, estorno 7,446161 e devido parcial 857,921936. São 1.813 serviços/1.820 linhas RC transpostos. PDF da Tabela 11 tem 14 páginas, o da 12 tem 2; as notas 8 terminam cortadas e a NOTA 10 não está presente. PSAP/apoio 0,3 e documentação física não podem ser validados com as planilhas atuais; o rural de Moto 0,9 permanece provisório.
- Relatório completo: `docs/faturamento-relatorio.md`. Evidência da extração: `docs/faturamento-validacao-contrato.json`. Totais: `docs/faturamento-9844-resultados.json`.
- Testes de integração com rollback: `node scripts/faturamento-testar.cjs`; verificação de tipos e build com `npm.cmd run typecheck` / `npm.cmd run build` no PowerShell.
- Conferência após migrations 021/022: `neo_fat_listar` retorna linhas e total com filtros/paginação em uma RPC autenticada; `src/lib/faturamento.ts` a chama em vez de consultar a view com contagem direta pelo PostgREST. As views `neo_fat_base`, `neo_fat_calculo` e `neo_fat_conferencia` usam dono da view para evitar checagem de RLS por linha em subconsultas, com `neo_tem_modulo('faturamento')` explícito na base e na conferência. A consulta antiga continua funcional para o frontend já publicado. Teste: `node scripts/faturamento-conferencia-testar.cjs`.

- Revisão visual e funcional de importação/contrato/equipe no Chrome desktop e celular; APIs do navegador simuladas com dados lidos da NEO. Importação real e testes transacionais verificados separadamente. Scripts `faturamento-planilhas-testar.cjs`, `faturamento-duas-planilhas-testar.cjs`, `faturamento-ui-testar.cjs`; extração geométrica em `faturamento-validar-pdf.py`.

## 8. Ferramentas · Cálculo de KM

Implementado em 05/11/2026. Quantos km uma equipe rodou, a partir do PDF "Percursos" do rastreador (colunas Data e hora, Eventos, Status, Velocidade e Coordenadas; cabeçalho com Agente "código / placa" e Intervalo). Tudo no navegador: nada vai para o banco e não há IA.

- Até 5 PDFs por vez. Relatórios do mesmo agente, placa e dia (dia do início do Intervalo) viram um percurso só; posição repetida em dois relatórios (horário + coordenada) conta uma vez.
- Leitura (`lerRelatorio`): agrupa os textos do pdf.js por página e altura (y); uma linha vale se tiver "dd/mm hh:mm:ss" e "lat ; lon". Velocidade = inteiro antes das coordenadas; evento = texto com "_"; status = o resto. O ano vem do Intervalo.
- Limpeza (`limpar`), só pontos falsos do rastreador:
  - **Posição presa:** velocidade 0, a mesma coordenada exata ≥ 3 vezes no dia e, em relação a um vizinho, salto > 2 km ou > 150 km/h (com > 0,5 km). Paradas reais na base ficam porque estão perto dos vizinhos.
  - **Vai e volta:** o ponto sai e o seguinte volta para perto do anterior (anterior→seguinte < metade do menor salto), com salto > 2 km nos dois lados ou > 150 km/h. Se o ponto em movimento é seguido por um parado que repete a posição anterior (eco), sai o parado. Repete até estabilizar.
- km = soma Haversine (raio 6.371 km) entre posições consecutivas que ficaram. Mostra também leitura bruta, linha reta início→fim e km por status (cada trecho conta para o status vigente no início dele).
- Avisos: relatório com ≥ 200 linhas que começa > 30 min depois do Intervalo pedido (o rastreador corta a exportação em 200 linhas), lacuna > 30 min entre relatórios e trechos > 150 km/h mantidos.
- **Km linear do contrato (cláusula 8.2.1, 05/11/2026):** as equipes são caminhonete em dupla. Na jornada, o que passar de 100 km vale 0,002803 US por km linear excedente (`KM_LINEAR_FRANQUIA`, `KM_LINEAR_FATOR_US`). A 8.2.2 (trios/quartetos/quintetos, base → serviço, 0,003208 US/km) não se aplica. A base é o km dos trechos nos **status marcados** na tela (todos por padrão; atalho "Só A caminho"). A cláusula fala em distâncias até o destino de cada serviço acionado pelo COD; qual status representa isso fica a critério de quem confere.
- **Status por trecho:** cada trecho recebe o último evento de status até o início dele, contando eventos de pontos descartados (só a coordenada era ruim).
- **Acionamentos (opcional, desligado por padrão):** "A caminho" abre, "Trabalhando" fecha com chegada, outro status fecha como interrompido; "A caminho" repetido com um aberto é ignorado. Mostra km percorrido e linha reta de cada um; clicar aproxima o mapa. Matheus (05/11): os status não são confiáveis, então fica como apoio e não entra em nenhum cálculo.
- **Mapa:** zoom pela rodinha, botões + / − / dia inteiro, arrastar para mover (até 60×), dica com horário, velocidade e status ao passar o mouse, régua de escala que acompanha o zoom. Trechos fora dos status marcados ficam cinza.
- Saídas: "Copiar resumo" (texto, com o km linear) e planilha de auditoria (abas Resumo, com status considerados e km linear; Posições, com km do trecho, acumulado, status do trecho, se entra no km linear e motivo de cada descarte; e Acionamentos (apoio), quando houver).
- Validação (05/11/2026, 5 PDFs reais): 8592/SHR0H56 17/09 = 130,7 km; 9477/SHQ0C04 27/09 = 134,9 km; 7812/SIG0A50 22/10 = 123,5 km; 4052/RUN3B56 24/10 (2 PDFs) = 174,1 km. Todos os descartados têm velocidade 0.

## 9. Disponibilidade da frota

Substitui a planilha "Disponibilidade Contrato 7360". Toda manhã, alguém confere no GDIS quem cadastrou ontem e registra o motivo de quem não cadastrou. Levantamento em `docs/disponibilidade-frota-analise.md`.

- **Módulo:** `disponibilidade` (lê e marca). Meta e valor só ADMIN. Rotas: `/disponibilidade` (abre no mês atual, em "Mês inteiro"; `?visao=dia&dia=AAAA-MM-DD`, `?mes=AAAA-MM`, `?sup=`) e `/disponibilidade/painel` (`?mes=` de 0 a 11, `?sup=`).
- **Banco (migrations 054 e 055):** `neo_disp_frotas` (grade, muda por migration), `neo_disp_lancamentos` (uma linha por dia e frota; sem linha = falta conferir), `neo_disp_config` (valor R$ 864 e meta). RPCs `neo_disp_mes` e `neo_disp_ano` devolvem JSON, porque um mês passa do limite de 1.000 linhas da API. Dia futuro é recusado pela RLS; início do controle em 23/03/2026.
- **Regra:** Veículo Quebrado, Atraso superior a 4h e Descadastramento Antecipado valem R$ 864 cada, mostrados como negativos. Atestado, Treinamento, Folga TAC, Folga de fim de escala (sigla FF, migration 059), Férias, Suspensão, ASO e Interstício valem R$ 0. Regras puras em `src/lib/disponibilidadeRegras.ts`.
- **Fim de semana automático (migration 060, 13/11/2026):** sábado e domingo ainda sem marcação são preenchidos como "Folga de fim de escala" (origem `AUTO`) por `neo_disp_preencher_fim_de_semana()`, chamada quando alguém abre a Conferência. `neo_disp_config.fim_semana_ate` guarda até que dia já foi preenchido: por isso "Limpar marcação" deixa o dia em "falta conferir" e ele não volta sozinho. Equipe desativada fica de fora; o Painel (`neo_disp_ano`) e os contadores de ocorrência da Conferência e do Excel não contam `AUTO`. Alterar à mão faz a origem virar `TELA`.
- **Feriado (migration 063, 15/12/2026):** marcar "Feriado" em qualquer célula (ou "Marcar como feriado" na lista do dia) vale para a coluna inteira: tabela `neo_disp_feriados` (um dia = feriado para todas as frotas), RPC `neo_disp_feriado_alterar(dia, feriado)`. Não vira linha em `neo_disp_lancamentos`: vale por derivação, como a equipe desativada, e cinza com bandeira (sigla FER no Excel). Marcar apaga as marcações do dia de todas as frotas, inclusive de quem trabalha em feriado. **Migration 064 (15/12/2026):** depois de marcado, a frota que trabalhou no feriado é marcada por cima (Cadastrou, ou Não cadastrou com o motivo, como Veículo Quebrado): a marcação aparece no lugar do cinza, conta e desconta como em dia comum (o Painel já lê qualquer lançamento); sem marcação a frota segue em feriado, R$ 0. A RLS aceita marcação em feriado (só recusa equipe desativada e dia futuro). Limpar a marcação devolve a frota ao feriado; remover o feriado deixa as marcações por cima e põe o resto em falta conferir. Dia com feriado conta como conferido. O preenchimento de fim de semana pula feriado.
- **Componentes:** estas telas usam shadcn (`src/components/ui`). Os tokens ficam em `@theme inline`, sem regra global. As telas antigas continuam como estão; a grade do mês tem CSS próprio (`disponibilidade.css`).
- **Conferir pela fatura:** a aba `Turma` da Fatura Completa (`horijr`, `horfjr`) mostra o início e o fim da jornada, mas chega depois e não traz a causa. Ainda não há integração.
- **Testes:** `disponibilidade-banco-testar` (transação desfeita) e `disponibilidade-ui-testar` (Supabase simulado; precisa de `.tmp-faturamento/disp-dados.json`).

