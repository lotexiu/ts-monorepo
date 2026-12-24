---
name: lotexiu-react
description: Use ao escrever ou corrigir componentes React com @lotexiu/react e os controles headless de @lotexiu/typescript. Cobre como ler signals sem a tela ficar parada, quando usar useMutableReactive, como ligar um controle a um componente com usePart, overlays com useLayer e as armadilhas do React Compiler e do StrictMode.
---

# Usando @lotexiu/react

## A regra que evita a maioria dos bugs

**Nunca leia um signal durante o render com `x()`. Leia com `useReactive(x)` e use o valor que ele devolve.**

O React Compiler (e `memo`/`useMemo`) decide pela identidade das referências. Um `count()` no JSX parece não depender de nada, então o resultado é reaproveitado e a tela fica parada, mesmo com o signal mudando.

```tsx
const count = signal(0)

function Errado() {
  return <p>{count()}</p>
}

function Certo() {
  const value = useReactive(count)
  return <p>{value}</p>
}
```

Não chame `useReactive(x)` só como gatilho enquanto lê `x()` no JSX. O hook re-renderiza, mas o compilador reaproveita o JSX antigo: foi assim que um relógio ficou parado.

Dentro de handlers de evento, ler com `x()` é correto: o evento roda na hora do clique, não no render.

## Qual hook usar

| Situação | Hook |
|---|---|
| Valor que é **substituído** a cada mudança (número, texto, objeto imutável, `computed`) | `useReactive(source)` |
| Valor **mutado no lugar** (`Set`, array, objeto seguido de `notify()`) | `useMutableReactive(source)` |
| Estado local que outros signals ou controles precisam enxergar | `useSignal(inicial)` |
| Valor derivado local | `useComputed(() => ..., [valoresDoReact])` |
| Valor calculado lendo vários signals | `useTracked(() => ..., [])` |
| Efeito colateral a cada mudança, sem re-renderizar | `useSubscribe(source, ouvinte)` |
| Atributos (`role`, `aria-*`) de uma parte de controle | `usePart(() => controle.parts.x(), [controle])` |

`useSignal` não re-renderiza sozinho: leia com `useReactive` onde a tela depende dele.

## Ligar um controle headless a um componente

Crie o controle uma vez com `useMemo`, leia o estado com `useReactive`, espalhe as partes com `usePart` e repasse o teclado:

```tsx
import { useMemo, useRef } from 'react'
import { Slider } from '@lotexiu/typescript'
import { PointerUtils } from '@lotexiu/dom'
import { usePart, useReactive } from '@lotexiu/react'

export function VolumeSlider({ label }: { label: string }) {
  const control = useMemo(() => new Slider({ min: 0, max: 100, value: 30 }), [])
  const trackReference = useRef<HTMLDivElement>(null)
  const ratio = useReactive(control.ratio)
  const root = usePart(() => control.parts.root(), [control])
  const thumb = usePart(() => control.parts.thumb(), [control])
  const offsetOf = (event: React.PointerEvent) => PointerUtils.offset(event, trackReference.current!, control.orientation)

  return (
    <div {...root}>
      <div
        ref={trackReference}
        className="slider-track"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          control.pointerDown(...offsetOf(event))
        }}
        onPointerMove={(event) => control.pointerMove(...offsetOf(event))}
        onPointerUp={control.pointerUp}
        onPointerCancel={control.pointerUp}
      >
        <div {...thumb} className="slider-thumb" aria-label={label} style={{ left: `${ratio * 100}%` }} onKeyDown={control.keydown} />
      </div>
    </div>
  )
}
```

O `KeyboardEvent` do React serve direto em `control.keydown`. Para vários controles iguais, extraia um componente de visualização por tipo (`SliderView`, `SelectView`...) e reuse em todo o app.

## Overlays: menus, selects, diálogos, popovers

Todo overlay se registra numa pilha (`LayerStack`) para que Escape e clique fora atinjam só o de cima. Se o componente que mostra o overlay for desmontado sem fechá-lo (por exemplo, a janela fechou com um menu aberto), o overlay fica preso na pilha e trava Escape e clique fora de todos os outros. Evite com `useLayer`:

```tsx
const size = useMemo(() => new Select<unknown, string>({ items: ['P', 'M', 'G'].map((value) => ({ value, label: value })) }), [])
useLayer(size, size.open)
```

Passe `controle.open` para `Select` e `Combobox`, e `controle.value` para `Dialog`, `Popover` e `Menu`.

## Hooks que dependem de elementos

`useDrag`, `useFloating`, `useFocusTrap`, `useWindowFrame` e `useVirtualizer` leem o `ref` uma vez, quando o componente monta. Se o elemento só aparecer depois (renderização condicional), a ligação nunca acontece e não há erro. Mantenha o elemento presente desde a montagem e esconda com CSS, ou use uma `key` para remontar o componente quando o elemento surgir.

## Armadilhas

As que valem para qualquer framework estão na skill `lotexiu-armadilhas`.

- **`onClick={lista.clear}` quebra** com métodos de signals, `selection`, `toggle`, `ValueHistory` e parecidos, que dependem do `this`. Escreva `onClick={() => lista.clear()}`. Ações de controles headless (`control.toggle`, `control.keydown`) podem ir soltas.
- **`useMemo(criarAlgo, [])`** é recusado pelo lint do React Compiler, que exige a função escrita ali: `useMemo(() => criarAlgo(), [])`.
- **Lógica que precisa ligar e desligar** (assinatura, Worker, temporizador) deve ter um `start()` que devolve a função de parar, chamado em `useEffect(() => pagina.start(), [pagina])`. Assim o StrictMode liga, desliga e liga de novo sem deixar nada preso.
- **StrictMode** roda efeitos duas vezes em desenvolvimento. Não crie assinaturas no render. Não chame `dispose()` de um signal ou controle guardado com `useMemo`: o mesmo objeto volta no segundo ciclo, já descartado, e "congela só em dev". `useSubscribe` e `useComputed` já limpam o que criam.
- **Superfícies de arraste** (sliders, gráficos, painéis) precisam de `user-select: none` e `touch-action: none`. Sem isso, arrastar seleciona texto ao redor.
- **Listas suspensas dentro de áreas com rolagem ou `overflow: hidden`** são cortadas. Perto da borda de baixo da janela, abra para cima.
- **Sombras e brilhos** (`box-shadow`) são cortados por `overflow` de um ancestral. Dê `padding` ao contêiner rolável, com margem negativa para compensar.
- **Número digitado**: aceite vírgula (`replace(',', '.')`) e nunca renderize `NaN`. Valide antes de entregar ao controle.
- **Autores de hooks próprios**: um hook que lê signal ou `ref` no render tem o mesmo problema do compilador. Leia dentro de efeito ou handler, ou use os hooks acima. Os hooks da lib têm a diretiva `'use no memo'` por esse motivo.
