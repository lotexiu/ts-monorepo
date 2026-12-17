# aleph-typescript

Monorepo (pnpm workspaces + Turborepo) que reúne minhas bibliotecas TypeScript e os apps que as consomem. Cada pacote vive em seu próprio repositório e entra aqui como submódulo git.

## Ver funcionando

**https://lotexiu.github.io/ts-monorepo/** — vitrines das bibliotecas, uma por framework.

| Vitrine | Endereço | Versão das bibliotecas |
|---|---|---|
| React (`react-desk`) | https://lotexiu.github.io/ts-monorepo/react-desk/ | **dev**: compilada daqui, com `workspace:*` (o estado mais recente dos pacotes) |
| Angular (`angular-desk`) | https://lotexiu.github.io/ts-monorepo/angular-desk/ | **dev**: mesma mesa de trabalho, com os 24 exemplos |
| Svelte (`svelte-desk`) | https://lotexiu.github.io/ts-monorepo/svelte-desk/ | **dev**: mesma mesa de trabalho, com os 24 exemplos |

A publicação é automática a cada push na `main` (`.github/workflows/pages.yml`). Uma versão da vitrine usando os pacotes publicados no npm ainda não existe.

## Skills para o Claude Code

Quem usa as bibliotecas com o Claude Code pode instalar cinco skills que guiam o projeto (como começar, como ligar ao React, ao Angular e ao Svelte, como manter a interface rápida):

```bash
/plugin install lotexiu --marketplace lotexiu/ts-monorepo
```

As skills ficam em [`plugins/lotexiu/skills`](plugins/lotexiu/skills).

## Pacotes (`packages/`)

| Pacote | Descrição |
|---|---|
| [`typescript`](https://github.com/lotexiu/typescript) | Núcleo sem dependência de framework: signals/computed, máscara de input, gerenciadores de teclado, mouse e tema, paleta de cores. |
| [`dom`](https://github.com/lotexiu/dom) | Única camada que toca o DOM: ponteiro, gestos, foco, posicionamento flutuante, canvas em Worker e variáveis CSS. |
| [`react`](https://github.com/lotexiu/react) | Adaptador React: hooks sobre signals (compatível com SSR e React Compiler). Veja [README-ReactWrapper.md](README-ReactWrapper.md). |
| [`angular`](https://github.com/lotexiu/angular) | Adaptador Angular: `fromReactive`, `track` e a diretiva `lxPart` ligam os signals da lib aos do Angular. |
| [`svelte`](https://github.com/lotexiu/svelte) | Adaptador Svelte 5: `fromReactive`, `track` e anexos (`part`, `portal`, `focusTrap`, `layer`, `floating`, `drag`, `windowFrame`...) via `{@attach}`. |
| [`br`](https://github.com/lotexiu/br) | CPF, CNPJ (alfanumérico), CEP, telefone e UF como dados validados por vetores de teste. |
| [`vite-utils`](https://github.com/lotexiu/vite-utils) | Plugins Vite para build das bibliotecas. |
| [`eslint-config`](https://github.com/lotexiu/eslint-config) | Configurações de ESLint compartilhadas. |
| [`typescript-config`](https://github.com/lotexiu/typescript-config) | `tsconfig.json` compartilhados. |

## Apps (`apps/`)

[`angular-desk`](https://github.com/lotexiu/angular-desk), [`react-desk`](https://github.com/lotexiu/react-desk) e [`svelte-desk`](https://github.com/lotexiu/svelte-desk).

## Como rodar

Requisitos: Node.js e [pnpm](https://pnpm.io).

```sh
git clone https://github.com/lotexiu/ts-monorepo.git
cd ts-monorepo
pnpm start      # sincroniza os submódulos e instala as dependências
pnpm build      # build de todos os pacotes (turbo)
pnpm dev        # modo de desenvolvimento
```

Outros scripts úteis: `pnpm format` (Prettier), `pnpm upd` (atualiza dependências), `pnpm outd` (lista desatualizadas) e `pnpm clean` (remove `node_modules` e limpa o cache).

## Estrutura

```
ts-monorepo/
├── apps/        # angular-desk, react-desk, svelte-desk (submódulos)
├── packages/    # typescript, dom, react, angular, svelte, br, vite-utils, eslint-config, typescript-config
├── turbo.json   # pipeline de build, lint e dev
└── pnpm-workspace.yaml
```
