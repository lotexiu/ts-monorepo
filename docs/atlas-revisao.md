# Atlas: o que falta, o que a vitrine precisou criar e proposta para os temas

Situação em 16/12/2026. Da seção "Temas", o atalho `StylePreset` já existe; o resto ainda é proposta.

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
| Mais partes de sistema operacional | Parcial: menus de contexto e "mostrar a área de trabalho". Faltam notificações, gerenciador de arquivos, áreas de trabalho virtuais, sons |
| Equalizador (referência em `estudio-equalizador.html`) | Próxima rodada |
| Mini navegador falso | Próxima rodada |
| Criar o próprio app | Próxima rodada |
| Mais funções das libs na vitrine | Próxima rodada (ver item 4) |

## 2. O que a vitrine precisou criar e poderia virar biblioteca

Em ordem de quanto facilitaria o uso.

| Candidato | O que aconteceu na vitrine | Onde ficaria |
|---|---|---|
| Criação rápida de estilo | `style-factory.ts` repete papéis, paletas, ajustes e variáveis CSS que quase todo estilo quer iguais | `typescript` (tema) |
| `persisted(chave, inicial)` | Cinco versões diferentes de "signal salvo no `localStorage`" | `typescript` |
| `useTicker` e `useNow` | Duas armadilhas reais: `useReactive(x)` usado só como gatilho é memorizado pelo React Compiler (relógio parado), e `ticker` descartado num efeito não volta no StrictMode (cronômetro parado) | `react`, com aviso no JSDoc de `useReactive` |
| Menu de contexto | `Menu` não tem "abrir neste ponto"; posição, foco e fechamento foram escritos no app | `typescript` + `react` |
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

### Componentes por estilo

`ThemeStyle` já aceita `components` de qualquer tipo, e a lib não precisa saber o que são. O app define os encaixes, com um padrão para cada um:

```ts
type TDeskComponents = {
	Background?: ComponentType;
	WindowFrame?: ComponentType<{ width: number; height: number; active: boolean }>;
	Surface?: ComponentType<{ children: ReactNode }>;
};
```

A janela desenha `WindowFrame` atrás do conteúdo quando o estilo o fornece.

### Como seriam os dois estilos que você descreveu

**Desenho à mão com "line boil".** O `WindowFrame` desenha a borda três vezes, cada uma com um tremor diferente (`ValueNoise` sobre os pontos de um retângulo, virando caminho com `PathBuilder`), e uma animação CSS alterna qual das três está visível, umas 8 vezes por segundo. Só a moldura muda, o texto não treme, e alternar opacidade é barato. O gerador de traço tremido seria um módulo novo pequeno em `typescript` (algo como `SketchUtils.variants(retângulo, { jitter, count: 3 })`). O fundo é papel amassado gerado por ruído.

**Paper Mario.** Superfícies com contorno grosso, sombra deslocada como recorte de papel, janela que abre "desdobrando" (animação de `transform`) e fundo em camadas com paralaxe. Usa os mesmos encaixes, sem nada novo na lib.

### Ordem sugerida

1. ~~`StylePreset` na lib e os estilos atuais reescritos com ele.~~ Feito.
2. Encaixe `WindowFrame` na vitrine.
3. Estilo "Rascunho" (line boil) com o gerador de traço tremido.
4. Estilo "Recorte" (Paper Mario).

O `StylePreset` fica em `@lotexiu/typescript` porque só combina o que o tema já tem. Estilos visuais prontos (CSS, SVG, componentes) são candidatos a uma lib própria depois que os dois primeiros existirem na vitrine.

## 4. Partes das libs que a vitrine ainda não mostra

- `language` e `parser`: um editor com realce de sintaxe é o exemplo natural.
- `br`: `cnpj`, `cep`, telefone e UF (só o CPF aparece).
- `subscription`, `cache`, `checksum`, `chunk`, `id`, `result`.
- `KeyboardState` e `MouseState`: um visor de teclas e ponteiro.
- `plain`: `Duration` e `PlainTime`.
- `useSignal`, `useComputed` e `useMutableReactive`.

## 5. Publicação

- **dev**: https://lotexiu.github.io/ts-monorepo/react-desk/, compilada no monorepo com `workspace:*`.
- **npm** (depois): o `react-desk` compilado sozinho com os pacotes publicados, em `lotexiu.github.io/react-desk`. Depende de publicar versões novas no npm, o que ainda não foi feito.

## 6. Versões pendentes

Combinado em 16/12/2026 para depois: publicar as libs no npm com versão nova e criar as tags correspondentes nas libs e no `react-desk` (que ainda não tem nenhuma).
