---
name: lotexiu-desempenho
description: Use quando a interface feita com as libs @lotexiu engasgar, perder quadros, rolar com atraso ou consumir CPU sem motivo, e antes de "otimizar" qualquer coisa. Ensina a medir (repinturas, layouts, renderizações), os custos mais comuns de CSS e canvas, e por que não mexer no núcleo reativo sem medir.
---

# Desempenho de interface

## Princípios

1. **Meça antes de mudar.** O núcleo reativo (`reactive-node`) foi construído a partir do modelo de signals do Angular e já é otimizado. Numa comparação com a versão publicada, várias micro-otimizações deram ganho de nanossegundos num caminho e perda de poucos por cento em outro, sem diferença visível na tela. O custo real de uma interface quase sempre está em pintura, camadas e renderizações desnecessárias, não nos signals.
2. **Teste em duas taxas de atualização.** O orçamento de um quadro é de 16,7 ms a 60 Hz e de 6,9 ms a 144 Hz. Trabalho desperdiçado que passa despercebido em 60 Hz aparece como engasgo em 144 Hz.
3. **Conte trabalho em vez de fps.** O Chrome sem janela (headless) e sem limite de quadros dá números enganosos. Conte repinturas, layouts e renderizações; elas não dependem da máquina.

## Rolagem com engasgo: procure repintura

Uma rolagem saudável não repinta nada: o navegador só desloca uma imagem já pronta, na GPU. Para conferir:

- No DevTools, abra Rendering e ligue **Paint flashing**. Ao rolar, nada deve piscar em verde.
- Ou grave um trace e conte os eventos `Paint` durante a rolagem (pelo protocolo do Chrome: `Tracing.start` com a categoria `devtools.timeline`, `Input.synthesizeScrollGesture` para rolar, e contar os eventos de nome `Paint`). Uma página saudável fica em zero ou perto disso.

Se repinta a cada quadro, **bissecte o CSS**: numa página mínima com um `div` rolável, aplique as regras em metades até achar a que reativa o problema.

Caso real: `::-webkit-scrollbar { width: 10px }` fazia o Chrome repintar a janela inteira a cada quadro de rolagem, em todos os 15 estilos do app de demonstração (de 100 a 140 ms pintando numa ida e volta, contra 0 a 8 ms depois da troca). **Nunca estilize a barra com `::-webkit-scrollbar`.** Use as propriedades padrão:

```css
* {
  scrollbar-width: thin;
  scrollbar-color: var(--outline) transparent;
}
```

## Outros custos conhecidos

| Custo | O que fazer |
|---|---|
| `backdrop-filter` (desfoque) | É caro por janela e por área, sobretudo sem GPU. Ofereça um ajuste para limitar o desfoque às janelas da frente; as de trás continuam translúcidas, nunca opacas de repente. |
| Filtros SVG sobre o fundo (refração) | Custo alto. Ofereça um botão para desligar. |
| Fundos animados e efeitos em canvas | Desenhe em Worker com `OffscreenCanvas` e pause quando não estiverem visíveis. |
| Animações que repintam (`stroke-dashoffset`, `background-position`) | Prefira animar `transform` e `opacity`. Se o efeito for intencional, aceite o custo. |
| Pintura pesada a cada passo de um slider | Faça debounce, use Worker ou renderize em resolução menor. |
| Listas e tabelas grandes | Use `useVirtualizer` em vez de renderizar tudo. |

## Renderizações desnecessárias

- Signals de alta frequência (fps, relógio, cronômetro) devem ser lidos com `useReactive` só em componentes pequenos, nas folhas da árvore. Um componente grande que lê esse signal re-renderiza tudo a cada quadro.
- Publique métricas a 4 a 10 vezes por segundo, não a cada quadro. Atualize o texto só quando o valor exibido mudar.
- Componentes que não estão visíveis (janela minimizada, aba oculta) não devem renderizar nem desenhar.
- Para ver o que renderiza: no React DevTools, ligue **Highlight updates when components render**. Durante uma rolagem, nada deve piscar.

## Receita

1. Reproduza o problema com um roteiro fixo (por exemplo, a mesma rolagem, o mesmo número de passos).
2. Conte: repinturas, layouts e renderizações.
3. Mude **uma** coisa.
4. Conte de novo, com a máquina parada: atualizações do sistema e outros programas mudam o resultado.
5. Só então mantenha a mudança.
