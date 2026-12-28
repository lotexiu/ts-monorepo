import { RadioGroup, Select, Slider, Switch, Tabs } from '@lotexiu/typescript'
import type { TWritable } from '@lotexiu/typescript'
import { canSpeak } from '../../accessibility/narrator'
import { COLOR_FILTER_MODES, COLOR_FILTERS, colorFilter, colorFilterMode, colorFilterStrength, cursorFinder, DWELL_SECONDS, dwellClick, dwellSeconds, FILTER_STRENGTH, flashOnNotice, highContrast, largeCursor, largeTargets, narratorEnabled, narratorRate, narratorSpeaks, plainFont, reduceMotion, solidSurfaces, soundCaptions, SPEECH_RATE, strongFocus, TEXT_SCALE, textScale, textSpacing } from '../../accessibility/preferences'
import { backdropSound } from '../../audio/backdrop-sound'
import { soundsEnabled } from '../../core/sounds'

export type TAccessibilitySetting = { readonly id: string; readonly label: string; readonly hint: string; readonly control: unknown; readonly isShown?: () => boolean }

export type TAccessibilitySection = { readonly title: string; readonly settings: readonly TAccessibilitySetting[] }

const FILTER_LABELS: Readonly<Record<string, string>> = { none: 'Nenhum', protanopia: 'Protanopia (sem vermelho)', deuteranopia: 'Deuteranopia (sem verde)', tritanopia: 'Tritanopia (sem azul)', grayscale: 'Tons de cinza', inverted: 'Cores invertidas' }
const MODE_LABELS: Readonly<Record<string, string>> = { correct: 'Ajudar a distinguir', simulate: 'Mostrar como a pessoa vê' }
const DEFICIENCIES: readonly (string | undefined)[] = ['protanopia', 'deuteranopia', 'tritanopia']

export const ACCESSIBILITY_TABS = [
	{ key: 'vision', label: 'Visão' },
	{ key: 'motion', label: 'Movimento e som' },
	{ key: 'input', label: 'Teclado e mouse' },
	{ key: 'reader', label: 'Leitor de tela' },
	{ key: 'check', label: 'Verificar' },
] as const

const percent = (value: number): string => `${Math.round(value * 100)}%`
const decimal = (value: number): string => value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

const switchFor = (id: string, label: string, hint: string, value: TWritable<boolean>): TAccessibilitySetting => ({ id, label, hint, control: new Switch({ value }) })

const sliderFor = (value: TWritable<number>, { MINIMUM, MAXIMUM, STEP }: { readonly MINIMUM: number; readonly MAXIMUM: number; readonly STEP: number }, format: (value: number) => string): Slider => new Slider({ min: MINIMUM, max: MAXIMUM, step: STEP, value, format })

export const createAccessibilityTabs = () => new Tabs<unknown, string>({ items: ACCESSIBILITY_TABS, key: (tab) => (tab as (typeof ACCESSIBILITY_TABS)[number]).key, label: (tab) => (tab as (typeof ACCESSIBILITY_TABS)[number]).label })

export function createAccessibilitySections(): Readonly<Record<string, readonly TAccessibilitySection[]>> {
	const filters = new Select<unknown, string>({ items: COLOR_FILTERS, label: (filter) => FILTER_LABELS[String(filter)], value: colorFilter })
	return {
		vision: [
			{
				title: 'Texto',
				settings: [
					{ id: 'text-scale', label: 'Tamanho do texto', hint: 'Aumenta letras e ícones. As janelas ficam do mesmo tamanho.', control: sliderFor(textScale, TEXT_SCALE, percent) },
					switchFor('text-spacing', 'Mais espaço no texto', 'Afasta letras, palavras e linhas, como pede a WCAG 1.4.12.', textSpacing),
					switchFor('plain-font', 'Letra simples', 'Troca a letra do tema por Verdana, com formas fáceis de separar.', plainFont),
				],
			},
			{
				title: 'Cor e contraste',
				settings: [
					switchFor('high-contrast', 'Alto contraste', 'Leva os tons do tema ao limite, engrossa as bordas e tira o vidro.', highContrast),
					switchFor('solid-surfaces', 'Sem transparência', 'Janelas e barra ficam opacas; o fundo não atrapalha a leitura.', solidSurfaces),
					{ id: 'color-filter', label: 'Filtro de cor', hint: 'Vale para tudo na tela, até fotos e o fundo animado.', control: filters },
					{ id: 'color-filter-mode', label: 'Para que serve o filtro', hint: 'Ajudar troca as cores que se confundem. Mostrar imita a visão da pessoa, para quem desenha telas.', control: new RadioGroup<string, string>({ items: COLOR_FILTER_MODES, label: (mode) => MODE_LABELS[mode], value: colorFilterMode }), isShown: () => DEFICIENCIES.includes(colorFilter()) },
					{ id: 'color-filter-strength', label: 'Força do filtro', hint: 'Diminua se as cores ficarem fortes demais.', control: sliderFor(colorFilterStrength, FILTER_STRENGTH, percent), isShown: () => colorFilter() !== 'none' },
				],
			},
		],
		motion: [
			{ title: 'Movimento', settings: [switchFor('reduce-motion', 'Reduzir movimento', 'Para o fundo, as aberturas e as transições. Já vem ligado se o sistema pedir.', reduceMotion)] },
			{
				title: 'Som',
				settings: [
					switchFor('captions', 'Legendas dos sons', 'Escreve cada som na tela, com uma seta do lado de onde ele vem. Funciona com o som desligado.', soundCaptions),
					switchFor('flash', 'Piscar nos avisos', 'A borda da tela acende uma vez, devagar, quando chega uma notificação.', flashOnNotice),
					switchFor('sounds', 'Sons do sistema', 'Os toques de janela, notificação e entrada.', soundsEnabled),
					switchFor('backdrop-sound', 'Som do fundo', 'Os sons do papel de parede animado.', backdropSound),
				],
			},
		],
		input: [
			{ title: 'Teclado', settings: [switchFor('strong-focus', 'Foco sempre bem visível', 'Contorno grosso no elemento em uso, mesmo com o mouse.', strongFocus)] },
			{
				title: 'Mouse',
				settings: [
					switchFor('large-cursor', 'Cursor grande', 'Troca o cursor por uma seta grande, com borda.', largeCursor),
					switchFor('large-targets', 'Alvos maiores', 'Botões e campos com pelo menos 44 pixels.', largeTargets),
					switchFor('cursor-finder', 'Achar o cursor', 'Aperte Ctrl duas vezes para ver onde ele está.', cursorFinder),
					switchFor('dwell-click', 'Clicar ao parar', 'Pare o ponteiro sobre um botão e o anel completa o clique.', dwellClick),
					{ id: 'dwell-seconds', label: 'Tempo parado', hint: 'Quanto esperar antes de clicar.', control: sliderFor(dwellSeconds, DWELL_SECONDS, (value) => `${decimal(value)} s`), isShown: dwellClick },
				],
			},
		],
		reader: [
			{
				title: 'Leitor de tela de demonstração',
				settings: [
					switchFor('narrator', 'Mostrar o que seria lido', 'Escreve no alto da tela a frase de cada elemento por onde você passa.', narratorEnabled),
					...(canSpeak
						? [
								{ ...switchFor('narrator-speaks', 'Falar em voz alta', 'Usa a voz do navegador. Ctrl interrompe.', narratorSpeaks), isShown: narratorEnabled },
								{ id: 'narrator-rate', label: 'Velocidade da fala', hint: 'De metade ao dobro do normal.', control: sliderFor(narratorRate, SPEECH_RATE, (value) => `${decimal(value)}×`), isShown: () => narratorEnabled() && narratorSpeaks() },
							]
						: []),
				],
			},
		],
	}
}
