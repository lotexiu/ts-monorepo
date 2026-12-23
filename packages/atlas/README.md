# @lotexiu/atlas

Pacote interno, não publicado, com as partes da vitrine Atlas que não dependem de framework. `react-desk`, `angular-desk` e `svelte-desk` usam o mesmo código daqui e cada uma só desenha a tela.

É consumido direto do TypeScript (`@lotexiu/atlas/core/desk` resolve para `src/core/desk.ts`), sem etapa de build: o empacotador de cada app compila junto.

## O que mora aqui

- `core/`: mesa de janelas, áreas de trabalho, painel, atalhos, notificações, métricas, definição dos apps (`app-definitions.ts`).
- `themes/`, `effects/`, `render/`: estilos e CSS, efeitos do mouse, programas de canvas e o Worker que os desenha.
- `apps/`: a lógica de cada exemplo (equalizador, navegador, terreno, criador de apps...).
- `ui/`: dados de gráficos, ícones em SVG, contagem progressiva.

## Regras

- Nada de React, Angular ou Svelte. O que muda entre frameworks entra por parâmetro: textos por `TFramework` (`core/framework.ts`), fundos e molduras por identificador (`backdrop`, `frame`).
- Workers são criados aqui dentro (`render/create-worker.ts`, por exemplo), para o caminho relativo funcionar nos três empacotadores.
- Comportamento novo de janela nasce aqui. Só vai para `@lotexiu/typescript` depois de provado pelas três vitrines.

`pnpm check` confere os tipos e `pnpm test` roda os testes.
