# Atlas: o que falta, o que a vitrine precisou criar e proposta para os temas

Situação em 16/12/2026.

## 1. Feedbacks

| Pedido | Situação |
|---|---|
| Tela de feedback | Feito: app "Enviar feedback" (abre uma issue preenchida no GitHub) |
| Arrastar atalhos, selecionar por área, criar atalhos | Feito |
| Relógio parado | Corrigido (ver item 2) |
| Calendário ao clicar na hora | Feito |
| Painel como no KDE (posição, altura, flutuante, centralizado, ocultar) | Feito, em "Configurações" |
| Botão principal (menu iniciar) | Feito |
| Tela de bloqueio, cursor customizado | Feito |
| Mais partes de sistema operacional | Quase tudo: menus de contexto, "mostrar a área de trabalho", notificações, áreas de trabalho virtuais e sons. Falta o gerenciador de arquivos |
| Equalizador (referência em `estudio-equalizador.html`) | Feito: app "Equalizador", com `BiquadUtils` e `LogScale` novos na lib |
| Mini navegador falso | Feito: app "Navegador", com abas, histórico e páginas que mostram `@lotexiu/br`, teclado e mouse, `PlainTime` e `Duration` |
| Criar o próprio app | Feito: app "Criador de apps" (HTML, CSS e JavaScript em iframe isolado, com realce pelo motor de linguagem da lib; os apps salvos entram no menu iniciar) |
| Mais funções das libs na vitrine | Em andamento (ver item 4) |

## 2. O que a vitrine precisou criar e poderia virar biblioteca

Em ordem de quanto facilitaria o uso.

| Candidato | O que aconteceu na vitrine | Onde ficaria |
|---|---|---|
| Criação rápida de estilo | `style-factory.ts` repete papéis, paletas, ajustes e variáveis CSS que quase todo estilo quer iguais | `typescript` (tema) |
| `persisted(chave, inicial)` | Cinco versões diferentes de "signal salvo no `localStorage`" | `typescript` |
| `useTicker` e `useNow` | Duas armadilhas reais: `useReactive(x)` usado só como gatilho é memorizado pelo React Compiler (relógio parado), e `ticker` descartado num efeito não volta no StrictMode (cronômetro parado) | `react`, com aviso no JSDoc de `useReactive` |
| Menu de contexto | `Menu` não tem "abrir neste ponto"; posição, foco e fechamento foram escritos no app | `typescript` + `react` |
| Notificações | Fila, histórico, "não perturbe" e avisos escritos no app (`core/notifications.ts`) | `typescript` (controle headless) |
| Seleção por área e arraste em grupo | Feito à mão em `DesktopIcons.tsx` | `typescript` (controle headless) |
| Guardar arquivos grandes (IndexedDB) | `blob-storage.ts` | `dom` |
| Gerenciador de Workers | Cada uso de Worker monta o próprio protocolo | `dom` |

Corrigido direto na biblioteca: `GestureUtils.track` recusava o arraste quando o próprio elemento arrastável era um botão.

## 3. Temas

### O problema

Um estilo novo hoje exige cerca de 90 linhas de fábrica (escritas no app) mais oito pares de tons e uma função de variáveis CSS. E um estilo só consegue trocar **variáveis CSS e o fundo**. Paper Mario ou desenho à mão precisam trocar a moldura da janela, o botão, o cartão.

### Proposta: três níveis sobre a mesma estrutura

A estrutura genérica (`ThemeStyle`) continua como está. Por cima dela, um atalho para o caso comum, usando as paletas prontas da lib.

**Nível 1: uma linha** (feito)

```ts
const lavanda = new StylePreset({ name: 'lavanda', accent: PALETTES_TYPES.Light.LAVENDER });
const tema = new Theme({ style: lavanda.style });
```

Entrega papéis com contraste exigido, ajustes (arredondamento, densidade, animações) e as variáveis CSS. `lavanda.palettes('#e8590c')` dá as paletas para outra cor de destaque.

**Nível 2: ajustar só o que importa** (feito)

```ts
const terminal = new StylePreset({
	name: 'terminal',
	accent: PALETTES_TYPES.Neon.NEON_GREEN,
	surfaces: 'neutral',
	tones: { background: { dark: 4, light: 92 } },
	tokens: ({ color }) => ({ font: 'monospace', 'window-border': `1px solid ${color('accent', 0.5)}` }),
});
```

Também aceita `adjustments` (somar ou traduzir), `status` (paletas de erro, sucesso e aviso) e `components`.

**Nível 3: tudo na mão**, com `new ThemeStyle(...)`, como antes.

Os 13 estilos da vitrine passaram a usar o `StylePreset`. As variáveis CSS geradas são iguais às de antes, menos no modo claro com o contraste alterado: ali o controle agia ao contrário e foi corrigido.

### Componentes por estilo (feito)

`ThemeStyle` já aceita `components` de qualquer tipo, e a lib não precisa saber o que são. O app define os encaixes:

```ts
type TStyleInfo = {
	Background: ComponentType;
	Frame?: ComponentType<{ width: number; height: number; seed: string }>;
};
```

A janela desenha `Frame` atrás do conteúdo quando o estilo o fornece. O resto (botão, cartão, campo) é trocado por CSS com `[data-style='...']`, sem componente.

### Os dois estilos descritos (feitos)

**Rascunho (line boil).** A moldura é desenhada três vezes, cada uma com um tremor diferente, e o CSS alterna qual está visível. Só o traço se mexe, o texto não. O traço tremido virou `SketchUtils` em `@lotexiu/typescript` (`line`, `rectangle`, `shape`, `variants`). O fundo é papel amassado com pautas e rabiscos.

**Recorte (Paper Mario).** Borda de papel rasgado com sombra deslocada, botões e ícones como adesivos, janela que abre desdobrando e fundo em camadas com paralaxe. Não precisou de nada novo na lib.

O `StylePreset` fica em `@lotexiu/typescript` porque só combina o que o tema já tem. Os estilos visuais prontos (CSS, SVG, componentes) são candidatos a uma lib própria, agora que os dois primeiros existem na vitrine.

## 4. Partes das libs que a vitrine ainda não mostra

- `cache`, `checksum` (só por dentro do `@lotexiu/br`), `chunk`, `result`.
- `useSignal`, `useComputed` e `useMutableReactive`.

Passaram a aparecer: `subscription` (notificações), `language` e `parser` (Criador de apps), `br` completo, `id`, `KeyboardState`, `MouseState`, `PlainTime`, `Duration` e `ValueHistory` (Navegador), filtros de áudio e escala logarítmica (Equalizador).

## 5. Publicação

- **dev**: https://lotexiu.github.io/ts-monorepo/react-desk/, compilada no monorepo com `workspace:*`.
- **npm** (depois): o `react-desk` compilado sozinho com os pacotes publicados, em `lotexiu.github.io/react-desk`. Depende de publicar versões novas no npm, o que ainda não foi feito.

## 6. Versões pendentes

Combinado em 16/12/2026 para depois: publicar as libs no npm com versão nova e criar as tags correspondentes nas libs e no `react-desk` (que ainda não tem nenhuma).
