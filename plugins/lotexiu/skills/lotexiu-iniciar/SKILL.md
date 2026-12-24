---
name: lotexiu-iniciar
description: Use ao começar ou revisar um projeto que usa as bibliotecas @lotexiu/* (typescript, dom, react, angular, svelte, br). Ajuda a escolher o pacote, instalar, importar por subcaminho e decidir onde cada código novo deve morar. Use também diante de erro de importação, de versão incompatível ou de dist desatualizado em monorepo.
---

# Começando com as bibliotecas @lotexiu

## Qual pacote para quê

| Pacote | Papel | Peer dependencies |
|---|---|---|
| `@lotexiu/typescript` | Núcleo sem framework e sem DOM: signals, controles headless (`Slider`, `Select`, `Form`...), máscara, tempo, `Decimal`, tema, animação. Sem dependências de runtime. | nenhuma |
| `@lotexiu/dom` | A única camada que toca o DOM: aplica partes headless, prende o foco, detecta clique fora, posiciona flutuantes, gestos, variáveis CSS, canvas. | `typescript` |
| `@lotexiu/react` | Hooks que ligam signals e partes headless ao React. | `typescript`, `dom`, `react >= 18` |
| `@lotexiu/angular` | Mesma ligação para Angular (`fromReactive`, `track`, diretiva `lxPart`). | `typescript`, `dom`, `@angular/core >= 19` |
| `@lotexiu/svelte` | Mesma ligação para Svelte 5: `fromReactive`, `track` e anexos (`part`, `portal`, `focusTrap`, `layer`, `floating`, `drag`...). | `typescript`, `dom`, `svelte >= 5.29` |
| `@lotexiu/br` | Regras do Brasil: CPF, CNPJ, CEP, telefone, UF. | `typescript` |

Versões atuais: `typescript` 3.x, `dom`, `react` e `angular` 2.x, `svelte` e `br` 1.x. Vindo da 2.x do `typescript`, leia `docs/guide/migration-3.md` do pacote.

## Instalar

```bash
pnpm add @lotexiu/typescript @lotexiu/dom @lotexiu/react
```

Funciona com npm e yarn também. Instale as peer dependencies junto, senão o gerenciador só avisa e o erro aparece depois.

## Importar

- Tudo sai de `@lotexiu/typescript`, e o bundler leva só o que for usado.
- Subcaminhos dão recortes menores: `/signals`, `/headless`, `/theme`, `/mask`, `/decimal`, `/time`, `/motion`, `/language`, `/natives`.
- Os métodos em `String`, `Object` e `Function` (`'olaMundo'.toKebabCase()`) são opcionais e só existem depois de `import '@lotexiu/typescript/globals'`. Sem esse import, nenhum prototype é alterado.

## Onde colocar código novo

1. Lógica pura e estado: no núcleo, em forma de controle headless quando for interface.
2. Medir ou escutar elementos do navegador: em `dom`.
3. Só a ligação com o framework: no adaptador (`react`, `angular` ou `svelte`).
4. Regra regional: em `br`, nunca no núcleo.
5. Catálogo, textos, telas e persistência: no seu app.

Antes de escrever um componente (tabela, select, modal, botão), procure no projeto se já existe um que sirva. Duas versões do mesmo componente é o jeito mais comum de a interface ficar inconsistente.

## Como um controle headless funciona

1. Crie o controle: ele guarda estado, teclado e ARIA, sem DOM.
2. Ligue a um elemento: em React com `usePart`, em JavaScript puro com `AttributeUtils.bind`.
3. Estilize como quiser: o visual é todo seu.

```ts
import { Slider } from '@lotexiu/typescript'
import { AttributeUtils, PointerUtils } from '@lotexiu/dom'

const volume = new Slider({ min: 0, max: 100, value: 30 })
AttributeUtils.bind(thumb, () => volume.parts.thumb())
thumb.addEventListener('keydown', volume.keydown)
track.addEventListener('pointerdown', (event) => volume.pointerDown(...PointerUtils.offset(event, track)))
```

## Signals em uma linha

`signal` e `computed` são funções: chame para ler (`count()`), use `.set` e `.update` para escrever. Dependências são rastreadas sozinhas. Se mutar um objeto no lugar (`Set`, array), avise com `.notify()`. Para agrupar escritas em uma notificação só, use `Signal.batch(() => { ... })`.

## Problemas comuns

- **Erro com `Symbol(node)`, escrita em `computed`, `Decimal` fora de ordem ou resultado vazio sem erro.** São usos errados conhecidos. Veja a skill `lotexiu-armadilhas`.
- **App em monorepo com `workspace:*` não vê a mudança na lib.** Os apps consomem o `dist` da lib. Rode `pnpm build` na lib depois de alterá-la. Se um servidor de desenvolvimento (Vite) estiver rodando, reinicie-o: reconstruir o `dist` por baixo dele o quebra.
- **A interface não atualiza.** Quase sempre é leitura de signal direto no render. Veja a skill `lotexiu-react`.
- **Tela com engasgos.** Meça antes de mudar. Veja a skill `lotexiu-desempenho`.
- **Não sei se a função existe.** Cada pacote tem `docs/api/README.md`, gerada do código e com todos os símbolos públicos, assinatura e exemplo. Consulte antes de reimplementar.
