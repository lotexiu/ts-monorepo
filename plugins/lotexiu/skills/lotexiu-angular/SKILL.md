---
name: lotexiu-angular
description: Use ao escrever ou corrigir componentes Angular com @lotexiu/angular e os controles headless de @lotexiu/typescript. Cobre fromReactive, track, a diretiva lxPart, como evitar ler input obrigatório cedo demais, hosts com display contents, iframes e a confusão entre o signal do Angular e o da lib.
---

# Usando @lotexiu/angular

O adaptador tem três peças: `fromReactive`, `track` e a diretiva `[lxPart]`. Todo o resto (teclado, portal, camadas, flutuantes) vem de `@lotexiu/dom` e do núcleo, ligado no seu componente.

## Ler signals da lib

| Situação | Use |
|---|---|
| Signal ou `computed` da lib, conhecido ao criar o componente | `fromReactive(fonte)` |
| Valor que depende de um `input()` (o controle chega por input) | `track(this.control, (controle) => controle.valor())` |

```ts
readonly control = input.required<Slider>()
readonly ratio = track(this.control, (slider) => slider.ratio())
```

`track` aceita também um objeto fixo no lugar do input. Tanto `fromReactive` quanto `track` precisam de contexto de injeção: chame-os em campo da classe ou no construtor.

## Ligar as partes de um controle

```html
<div [lxPart]="control()" partName="thumb" [partKey]="chave" (keydown)="control().keydown($event)"></div>
```

O input se chama `partName`, porque `part` é atributo nativo do HTML. Estilize pelos atributos `data-*` (`[data-state='on']`, `[data-highlighted]`).

## Armadilhas encontradas ao portar o Atlas

As que valem para qualquer framework estão na skill `lotexiu-armadilhas`.

- **Método passado como valor**: `(click)="lista.clear()"` no template é seguro. Quebra ao entregar o método solto, como em `[aoLimpar]="lista.clear"` ou `onDestroy(marcados.clear)`, porque ele depende do `this`. Passe uma função de seta criada na classe.
- **Medir logo depois do evento**: o Angular desenha no ciclo seguinte. Em testes, espere o elemento aparecer em vez de ler o DOM na mesma hora da tecla ou do clique.
- **Dois `signal`**: o do Angular e o da lib têm o mesmo nome. Importe um com alias (`signal as reactiveSignal`) para não misturar; o da lib se lê com `x()` mas só o do Angular dispara a detecção de mudanças por si.
- **Input obrigatório em inicializador de campo**: `input.required()` lança NG0950 se lido antes de o Angular preencher. Leia dentro de `computed`, `effect` ou `track`, nunca direto no `= ...` do campo.
- **Host que envolve filhos de layout**: o elemento do componente (`<lx-tabs>`) vira um filho extra e quebra `grid`, `flex` e regras como `.pai > div`. Use `host: { style: 'display: contents' }`. Se o CSS compartilhado usa `>`, acrescente a regra que passa pelo host (`.pai > lx-tabs > div`).
- **`sandbox` e `srcdoc` de iframe** não aceitam binding (NG0910 ou o sanitizador). Crie o iframe de forma imperativa num componente próprio.
- **`NgComponentOutlet` com `inputs`**: toda chave precisa ser um input declarado do componente; passe só o que ele declara.
- **Overlays**: não há equivalente de `useLayer`. Se um componente que abriu um menu pode ser destruído com ele aberto, feche o overlay no `ngOnDestroy` ou num `effect` com `onCleanup`, senão ele fica preso na pilha e Escape e clique fora deixam de funcionar nos outros.
- **Portal**: mover o nó para o `<body>` precisa esperar `afterNextRender`, porque o Angular reanexa o nó no primeiro ciclo.
- **`keydown`**: um handler que retorna `false` vira `preventDefault` no Angular. Devolva `void` se não quer isso.
- **Detecção de mudanças**: com `OnPush`, leia tudo por `fromReactive`/`track`; um `x()` solto no template não é reavaliado quando a lib muda.
