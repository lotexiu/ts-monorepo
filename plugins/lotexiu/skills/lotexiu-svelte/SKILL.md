---
name: lotexiu-svelte
description: Use ao escrever ou corrigir componentes Svelte 5 com @lotexiu/svelte e os controles headless de @lotexiu/typescript. Cobre fromReactive, track, os anexos part, portal, focusTrap, layer, outsidePointer, floating, drag, panZoom, windowFrame e virtualizer, e as armadilhas com runas e bind:this.
---

# Usando @lotexiu/svelte

Exige Svelte 5.29 ou mais novo (anexos `{@attach}`). O pacote é TypeScript puro: não traz arquivos `.svelte` nem runas, só funções.

## Ler signals da lib

| Situação | Use |
|---|---|
| Signal ou `computed` da lib | `const valor = fromReactive(fonte)`, lido por `valor.current` |
| Qualquer leitura de vários signals | `const razao = track(() => slider.ratio())`, lido por `razao.current` |

Funcionam em template, `$derived` e `$effect`. Ler `fonte()` direto no template não é reativo para o Svelte; use sempre `.current`.

## Ligar controles com anexos

```svelte
<div {@attach part(volume, 'root')}>
  <div {@attach part(volume, 'thumb')} onkeydown={volume.keydown}></div>
</div>
```

| Anexo | Quando |
|---|---|
| `part(controle, 'nome', chave?)` | sempre: aplica `role`, `aria-*` e `data-*` da parte |
| `portal(alvo?)` | popovers, menus e diálogos que não podem ser cortados por `overflow` |
| `focusTrap()` | diálogos modais; começa em `data-autofocus` e devolve o foco ao fechar |
| `layer(controle, aberto)` | overlay que pode sumir sem fechar (a janela fechou com menu aberto) |
| `outsidePointer(tratador, também?)` | fechar ao clicar fora |
| `floating(popover, âncora)` | flutuante junto à âncora, com virada automática de lado |
| `drag`, `panZoom`, `windowFrame`, `virtualizer` | gestos e lista virtual |

Estilize pelos atributos `data-*` (`[data-state='on']`, `[data-highlighted]`).

## Armadilhas encontradas ao portar o Atlas

As que valem para qualquer framework estão na skill `lotexiu-armadilhas`.

- **Prop lida dentro de `track`**: se o controle chega por prop e pode ser trocado, crie o `track` dentro de `$derived`: `const valor = $derived(track(() => control.value()))`. Sem o `$derived`, ele continua preso ao controle antigo.
- **Prop que some enquanto a lib ainda a lê** ("Vários listeners lançaram erro", com `undefined` dentro): props são lidas na hora, e um filho que está sendo removido (um submenu fechando) já enxerga `undefined`. Se o componente vive só enquanto aquele controle existe, guarde-o na criação: `const control = untrack(() => menu)`.
- **`onclick={lista.clear}` quebra** com métodos de signals, `selection`, `toggle` e parecidos, que dependem do `this`. Escreva `onclick={() => lista.clear()}`.
- **Nomes das runas**: uma variável chamada `state` ou `derived` colide com `$state`/`$derived` (`store_rune_conflict`). Use nomes descritivos (`stateSelect`, `valorDerivado`).
- **`bind:this` volta a `null`** quando o elemento é desmontado. Tipe como `HTMLElement | null` e confira antes de passar para `FocusUtils.trap` ou para anexos.
- **Portal**: no `Popover` o portal move o próprio nó; no `Dialog` move o fundo escurecido. O trap de foco fica num `$effect` do componente, que roda depois dos anexos.
- **Componentes de tipos diferentes numa tabela** (`Map<string, Component<any>>`): tipar como `Component<any>`, senão o TypeScript recusa props diferentes.
- **Worker**: `new Worker(new URL('./arquivo.ts', import.meta.url), { type: 'module' })` funciona direto com Vite.
- **Atributos de iframe** (`sandbox`, `srcdoc`) aceitam binding normal em Svelte, ao contrário do Angular.
