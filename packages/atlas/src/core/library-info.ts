import type { TFramework } from './framework'

export type TLibraryInfo = { readonly package: string; readonly summary: string }

const TYPESCRIPT = '@lotexiu/typescript'
const DOM = '@lotexiu/dom'
const BRAZIL = '@lotexiu/br'

const LIBRARY_INFO: Readonly<Record<string, TLibraryInfo>> = {
	signal: { package: TYPESCRIPT, summary: 'Valor reativo: quem lê dentro de um computed ou componente é avisado a cada mudança.' },
	Switch: { package: TYPESCRIPT, summary: 'Controle headless liga/desliga com aria-checked e teclado.' },
	Checkbox: { package: TYPESCRIPT, summary: 'Marcado, desmarcado ou misto.' },
	RadioGroup: { package: TYPESCRIPT, summary: 'Uma escolha entre várias, com setas movendo o foco.' },
	Slider: { package: TYPESCRIPT, summary: 'Valor numérico com passo, teclado e arraste.' },
	Select: { package: TYPESCRIPT, summary: 'Lista fechada com foco no gatilho e busca por digitação.' },
	Combobox: { package: TYPESCRIPT, summary: 'Campo que filtra as opções enquanto se digita.' },
	Listbox: { package: TYPESCRIPT, summary: 'Lista com seleção simples ou múltipla.' },
	Tabs: { package: TYPESCRIPT, summary: 'Abas com painel ligado por aria.' },
	Menu: { package: TYPESCRIPT, summary: 'Menu de ações que pula itens desabilitados.' },
	Pagination: { package: TYPESCRIPT, summary: 'Páginas com reticências calculadas sozinhas.' },
	Dialog: { package: TYPESCRIPT, summary: 'Janela modal ou não, com motivo de fechamento.' },
	Popover: { package: TYPESCRIPT, summary: 'Dialog ancorado a outro elemento, com posição calculada.' },
	TextField: { package: TYPESCRIPT, summary: 'Texto com máscara, validação e estado de toque.' },
	Form: { package: TYPESCRIPT, summary: 'Cria os controles a partir de um objeto de definições.' },
	Mask: { package: TYPESCRIPT, summary: 'Máscaras de texto, número e data, com valor tipado.' },
	WindowFrame: { package: TYPESCRIPT, summary: 'Posição, tamanho e estado de uma janela: mover, redimensionar, maximizar.' },
	WindowManager: { package: TYPESCRIPT, summary: 'Pilha de janelas: abrir, focar, minimizar, ordem de camadas.' },
	ColorExtractionUtils: { package: TYPESCRIPT, summary: 'Acha as cores principais de uma imagem pelos pixels e sugere qual serve de destaque.' },
	ImageUtils: { package: DOM, summary: 'Lê os pixels de uma imagem, quadro de vídeo ou canvas, em tamanho reduzido.' },
	GestureUtils: { package: DOM, summary: 'Liga ponteiro e teclado do navegador aos controles de janela e zoom.' },
	'GestureUtils.panZoom': { package: DOM, summary: 'Roda do mouse e arraste ligados ao PanZoom.' },
	PanZoom: { package: TYPESCRIPT, summary: 'Posição e escala de um conteúdo grande.' },
	Virtualizer: { package: TYPESCRIPT, summary: 'Calcula quais linhas existem no DOM numa lista enorme.' },
	ScrollUtils: { package: DOM, summary: 'Mantém o Virtualizer sincronizado com a rolagem.' },
	LinearScale: { package: TYPESCRIPT, summary: 'Converte valores em posições e de volta; gera marcas de eixo.' },
	PathBuilder: { package: TYPESCRIPT, summary: 'Monta caminhos SVG: curvas, arcos, fatias, polígonos.' },
	Series: { package: TYPESCRIPT, summary: 'Anel de amostras com média, mediana e percentis.' },
	Spring: { package: TYPESCRIPT, summary: 'Valor que segue um alvo como uma mola.' },
	Tween: { package: TYPESCRIPT, summary: 'Transição de um valor com curva de easing.' },
	ValueNoise: { package: TYPESCRIPT, summary: 'Ruído suave e fractal, com semente.' },
	Random: { package: TYPESCRIPT, summary: 'Números aleatórios com semente: mesma semente, mesma sequência.' },
	StringUtils: { package: TYPESCRIPT, summary: 'Utilidades de texto, como remover acentos para buscar.' },
	Theme: { package: TYPESCRIPT, summary: 'Modo, contraste, paletas e verificação de contraste.' },
	ThemeStyle: { package: TYPESCRIPT, summary: 'Define paletas, papéis de cor e tokens de um estilo.' },
	CssVariableUtils: { package: DOM, summary: 'Escreve os tokens do tema como variáveis CSS.' },
	ParticleSystem: { package: TYPESCRIPT, summary: 'Partículas com gravidade, atrito, quique, vida útil e forças.' },
	EasingUtils: { package: TYPESCRIPT, summary: 'Curvas de easing para animações.' },
	StopWatch: { package: TYPESCRIPT, summary: 'Cronômetro de voltas com pausa, média e estimativa.' },
	CalendarUtils: { package: TYPESCRIPT, summary: 'Grade de um mês com os dias vizinhos, sem DOM.' },
	PlainDate: { package: TYPESCRIPT, summary: 'Data sem fuso: soma, diferença e comparação exatas.' },
	Semaphore: { package: TYPESCRIPT, summary: 'Limita quantas tarefas assíncronas rodam ao mesmo tempo, em fila justa.' },
	Mutex: { package: TYPESCRIPT, summary: 'Exclusão mútua assíncrona: um semáforo de uma permissão.' },
	PriorityQueue: { package: TYPESCRIPT, summary: 'Fila onde sai primeiro o de maior prioridade, estável nos empates.' },
	ValueHistory: { package: TYPESCRIPT, summary: 'Histórico de valores com desfazer e refazer.' },
	AhoCorasick: { package: TYPESCRIPT, summary: 'Procura muitas palavras de uma vez em um texto.' },
	Decimal: { package: TYPESCRIPT, summary: 'Aritmética decimal exata, sem os erros do ponto flutuante.' },
	Matrix: { package: TYPESCRIPT, summary: 'Matrizes e transformações 2D.' },
	cpf: { package: BRAZIL, summary: 'Validação e formatação de CPF.' },
	cnpj: { package: BRAZIL, summary: 'Validação e formatação de CNPJ.' },
	cep: { package: BRAZIL, summary: 'Validação e formatação de CEP.' },
	phone: { package: BRAZIL, summary: 'Validação e formatação de telefone brasileiro.' },
}

export function createLibraryDescriber({ id, reactiveReader }: TFramework): (name: string) => TLibraryInfo | undefined {
	const reader: TLibraryInfo = { package: `@lotexiu/${id}`, summary: reactiveReader.summary }
	return (name) => (name === reactiveReader.name ? reader : LIBRARY_INFO[name])
}
