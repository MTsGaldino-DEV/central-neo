# Fila de fechamento: linhas por serviço, Supervisor e importação das NSRI

Aprovado pelo Matheus em 11/12/2026 (opção B).

## Por quê

Um serviço pode ter duas cobranças (duas NSMP na NSIS, duas NSMC na NSRI), cada uma com equipe e
etapa próprias. A equipe precisa ver o supervisor, e as NSRI precisam sair da planilha de controle.

## Abordagens

- **A. Cópia do serviço** (`246731013-2`): rápida, mas o Faturamento e a busca pelo número não
  enxergariam o valor da cópia.
- **B. Linhas do mesmo serviço (escolhida):** o serviço continua um só; cada linha é uma "parte" com
  sua NSMP/NSMC, equipe, supervisor e etapa.

## Dados

- `neo_nsis_itens.parte` (padrão 1). `neo_nsis_partes(servico, parte ≥ 2)` guarda o que é por linha:
  `fluxo_novo`, `supervisor_equipe`, `data_lancamento_sf`. A linha 1 continua em `neo_nsis`.
- `neo_vw_nsis` devolve uma linha por (serviço, parte), com `parte`, `posicao` e `qtd_partes`.
- Serviços que já têm duas NSMP são separados em duas linhas pela migration (46 em 11/12/2026).
- "Sem cobrança" continua valendo para o serviço inteiro; só é oferecido com uma linha só.

## Tela

- Sai a coluna Localidade; entra Supervisor (filtro, ordem). O filtro "Localidade" do painel Filtros fica.
- Número do serviço com selo `1/2` quando há mais de uma linha.
- Ação **Duplicar** (módulo Manutenção) em linha com códigos: cria linha vazia em "Em revisão".
  Não cria segunda linha vazia.
- **Excluir** numa linha de serviço com várias apaga só ela; com uma só, apaga o serviço.
- NSMP / NSPR / NSMC repetida em **outra linha** (mesmo serviço ou não) pinta de amarelo e pede
  confirmação, como já era.

## Supervisor

Gravado quando a equipe entra num item (gatilho no banco, pela frota da Disponibilidade). Equipe fora
das frotas: continua o campo manual. A migration preenche o que já existe.

## Importação da planilha de controle

Abas `MANUTENÇÃO - 211 NSIS` e `MANUTENÇÃO - 211 TRAFO` (NSRI). TRIPSAVER fica de fora.
Cada NSMP/NSMC de um serviço vira uma linha. Reimportar não duplica (serviço + número).

Regras da aba TRAFO (aprovadas): célula `a/b` vira duas linhas; "APOIO" e "PAGO NA FATURA" entram sem
NSMC, com o texto na observação.

Decisões do Claude (rever se necessário):

- Célula com duas NSMC: o valor fica na primeira linha e a segunda entra com 0 (a planilha só traz a soma).
- NSMC grava também como NSPR (regra do sistema). Tipo NSRI. Itens são histórico: sem AP ficam em
  "Aguardando fatura".
- `EQUIPE` que não é número de 3 a 6 dígitos (ex.: reserva de 10 dígitos, "exec") não vira equipe; o
  texto vai para a observação do item.
- A coluna SITUAÇÃO vira a descrição do item.
- Duplicar não copia equipe nem códigos.

## Fora

Fluxo de reprova (aguardando explicação do Matheus). Publicação (migration 062 + push) só com o OK dele:
o app novo e a view nova precisam entrar juntos.
