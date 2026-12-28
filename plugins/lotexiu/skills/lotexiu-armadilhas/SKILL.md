---
name: lotexiu-armadilhas
description: Use ao escrever, revisar ou depurar código que usa @lotexiu/typescript ou @lotexiu/dom em qualquer framework, sobretudo diante de "Cannot read properties of undefined (reading 'Symbol(node)')" ou "(reading 'Symbol(internal)')", "Escrever num signal durante o cálculo de um computed não é permitido", ordenação errada de Decimal ou de nomes com acento, lista mutada que não atualiza a tela, resultado vazio sem nenhum erro, ou canvas de fundo que reage a cliques em outros elementos. Lista os usos errados que já causaram bugs reais, com a causa e a forma certa.
---

# Armadilhas das bibliotecas @lotexiu

Os itens 1 a 8 foram reproduzidos na versão 3.3.1 do `@lotexiu/typescript`, e o 9 na 2.3.0 do `@lotexiu/dom`. O TypeScript não avisa em quase nenhum deles.

## Pelo sintoma

| Sintoma | Causa provável |
|---|---|
| `Cannot read properties of undefined`, com `(reading 'Symbol(node)')`, `'Symbol(internal)'`, `'set'` ou `'update'` | Método passado solto, sem o dono (item 1) |
| `Escrever num signal durante o cálculo de um computed…` | Escrita dentro de `computed` (item 2) |
| Um recurso some ou cai no plano B, sem erro nenhum | Um `catch` vazio escondeu a exceção (item 3) |
| Valores `Decimal` fora de ordem | Comparação com `<` ou `sortBy` direto (item 4) |
| "Érica" depois de "Zé" | Ordenação sem tirar o acento (item 5) |
| A lista mudou e a tela não | Mutação sem `notify()` (item 6) |
| Lista de resultados vazia, ou `[]` onde devia haver itens | Argumentos fora de ordem (item 7) |
| O canvas de fundo reage a cliques em janelas e menus | Falta `acceptsPointer` (item 9) |
| O canvas recomeça do zero quando um ajuste muda | `mount` dentro de um efeito que lê signals (item 9) |
| O leitor de tela diz só "diálogo", ou o verificador acusa `aria-labelledby` sem destino | Falta `label`, ou título e descrição que não são desenhados (item 10) |
| Fechar o painel joga o foco no início da página | Foco inicial movido à mão (item 10) |

## 1. Não passe métodos soltos

Signals e várias classes compartilham os métodos entre as instâncias, para gastar menos memória. Por isso o método depende do `this` e quebra quando vai sozinho para um evento ou é desestruturado. O tipo aceita, e o erro só aparece no clique.

```tsx
<button onClick={marcados.clear}>Limpar</button>          // quebra
<button onClick={() => marcados.clear()}>Limpar</button>  // certo

const { set } = contador      // quebra ao chamar
```

| Quebra solto | Pode ir solto |
|---|---|
| `signal` (`set`, `update`, `notify`), `computed` (`subscribe`) | Ações e `keydown` dos controles headless (`Switch`, `Slider`, `Select`, `Dialog`, `Pagination`…) |
| `selection`, `toggle`, `activeIndex`, `bitFlag` | `sort`, `task` |
| `ValueHistory`, `StopWatch`, `PanZoom` | |

Na dúvida, use a função de seta: funciona sempre.

## 2. `computed` só calcula

Escrever num signal dentro de um `computed` lança erro. Vale também para escrita indireta, feita por algo que você chama lá dentro. Efeito colateral vai em `effect` ou `subscribe`.

Crie objetos da lib **fora** do `computed` e só os use dentro. Construtores podem gravar em signals próprios, e recriar tudo a cada mudança também é desperdício:

```ts
const linguagem = Language.define(TypescriptLang)
const tokens = computed(() => linguagem.analyze(codigo()).tokens)
```

`Language.define` dentro de um `computed` lança erro em qualquer versão. Até a 3.3.1, `analyze` e `parse` também lançam: nessas versões, chame-os num `effect` ou `subscribe` e guarde o resultado num signal.

## 3. Não engula o erro

```ts
try { return linguagem.analyze(codigo) } catch { return semRealce }   // esconde o motivo
```

Um `catch` assim deixou um editor sem cores e sem nenhuma pista: o erro era o do item 2. Se precisar de um plano B, registre o erro (`console.error(erro)`) e teste que o caminho normal acontece, não só que nada quebrou.

## 4. `Decimal` não se compara com `<` nem com `===`

`Decimal` vira texto nos operadores. `Decimal.from('9') < Decimal.from('10')` é `false`, porque `"9"` vem depois de `"10"`. E `===` compara a referência.

```ts
preco.lessThan('10')
preco.equals('1')
Decimal.compare(esquerda, direita)
ArrayUtils.sortBy(pedidos, { key: (pedido) => pedido.total.toMinor(2) })
```

`toMinor(2)` devolve centavos em `bigint`, que ordena certo. `PlainDate` pode usar `<`, porque o texto ISO segue a ordem do calendário, mas para igualdade use `equals`.

## 5. Ordenar e buscar texto em português

`ArrayUtils.sortBy` compara com `<`, então letras acentuadas vão para o fim. Tire o acento na chave, e faça o mesmo dos dois lados de uma busca:

```ts
const semAcento = (texto: string) => StringUtils.noAccent(texto).toLowerCase()
ArrayUtils.sortBy(pessoas, { key: (pessoa) => semAcento(pessoa.nome) })
```

## 6. Mutar no lugar exige `notify()`

`lista().push(item)` não avisa ninguém, e `lista.set(lista())` com o mesmo array também não, porque a referência é igual. Prefira um valor novo, ou avise:

```ts
lista.set([...lista(), item])
lista().push(item); lista.notify()
```

## 7. Ordem de argumentos que engana

| Certo | O que acontece trocado |
|---|---|
| `AsyncUtils.mapConcurrent(itens, limite, funcao)` | Lista de posições vazias, sem erro |
| `BitwiseUtils.enabledKeys(valor, mapa)` | `[]`, sem erro |

O TypeScript acusa as duas trocas. Em JavaScript puro, ou com `any`, não há aviso.

## 8. `debouncedValue` tem dois valores

Ler `busca()` dá o texto atual; `busca.debounced()` só muda depois da pausa. Mostre o primeiro no campo e filtre pelo segundo. Em testes, avance o relógio antes de conferir o filtro.

## 9. `CanvasUtils.mount`: ponteiro, efeitos e som

- Com `interactive: true`, o programa recebe os eventos da página inteira, inclusive os que caem em janelas, menus e barras na frente do canvas. Se só o fundo deve reagir, passe `acceptsPointer` (`dom` 2.3.0 ou mais nova). A resposta dada ao apertar o botão vale até soltar, então arrastar algo por cima não mexe no desenho.
- Montar dentro de um `effect` do Angular ou do Svelte faz de todo signal lido ali uma dependência: qualquer ajuste derruba o Worker e o desenho recomeça. Leia só o que exige remontar (programa, interatividade) e envolva o resto em `untracked`/`untrack`; mudanças vão por `setSettings`, `setPace` e `setAnimated`.
- No Worker não há `AudioContext` nem DOM. Para tocar um som ou contar pontos, o programa chama `emit(nome, detalhe)`, segundo parâmetro de `create`, e a página responde em `onEvent`.
- `setSettings` redesenha na hora. Se um campo de cor manda dezenas de valores por segundo e cada um refaz a cena, use `debouncedValue` antes.

```ts
CanvasUtils.mount({
	container, program: 'fundo', createWorker, interactive: true,
	acceptsPointer: (event) => event.target === container,
	onEvent: (name, detail) => tocar(name, detail),
})
```

## 10. Diálogos e painéis: nome, foco inicial e volta

O conteúdo de `Dialog`, `AlertDialog` e `Popover` precisa de um nome. A parte `content` aponta para as partes `title` e `description`. Se a tela não desenha uma delas, o atributo aponta para o nada e o leitor de tela não diz o que abriu.

| O que a tela mostra | Como criar |
|---|---|
| Título e descrição | `new Dialog()` e as partes `title` e `description` |
| Só o título | `new Dialog({ described: false })` e a parte `title` |
| Nenhum dos dois (painéis, menus de ajustes) | `new Popover({ label: 'Ajustes rápidos' })` |

O foco é da lib. Não chame `focus()` ao montar:

- Marque o campo que deve começar com o foco usando `data-autofocus` (ou `autofocus`). Sem marca, o diálogo modal foca o primeiro controle e o painel não modal deixa o foco no gatilho.
- O painel não modal entra na ordem do Tab logo depois do gatilho, mesmo com o portal no fim do `body`, e devolve o foco ao fechar. Quem faz isso é `FloatingUtils.follow`, já usado por `useFloating` (React) e `floating` (Svelte). No Angular, chame `follow` num efeito e devolva a função dele na limpeza.
- Ligando `FocusUtils.trap` à mão depois que o foco já entrou, passe o segundo argumento: o elemento que estava focado antes. `useFocusTrap` e `focusTrap` já fazem isso.
- No Angular, o conteúdo projetado (`<ng-content>`) nasce antes de o painel abrir. Uma diretiva que foca ao ser criada age cedo demais; use a marca.

`label`, `described`, `data-autofocus` e a entrada na ordem do Tab existem a partir de `typescript` 3.5.0 e `dom` 2.4.0. A volta do foco com `autoFocus` pede também `react` 2.0.2 ou `svelte` 1.0.2.

## 11. Sobreposição criada já aberta e contorno no alto contraste

Os dois casos são defeitos do `typescript` até a 3.5.0, corrigidos na 3.5.1. Atualize em vez de contornar.

- `new Dialog({ value: true })` criado no render: no StrictMode a cópia descartada ficava no topo da `LayerStack`, e o Esc e os atalhos paravam de responder. Agora a camada só entra quando a parte `content` é lida para desenhar. Se você monta a sobreposição sem `parts.content()`, chame `control.layers.enter(control.id)` ao desenhar.
- `Theme` com `contrast: 1` e um `StylePreset`: o `outline` sumia no fundo. Agora ele se afasta da superfície.

## Ao achar uma armadilha nova

Reproduza num roteiro mínimo e veja se é erro de uso ou defeito da lib. Defeito se corrige na lib, com teste. Erro de uso entra aqui, com sintoma, causa e forma certa.
