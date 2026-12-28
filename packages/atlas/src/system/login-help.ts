import { signal, Switch, writable } from '@lotexiu/typescript'
import { highContrast, narratorEnabled, reduceMotion, strongFocus, TEXT_SCALE, textScale } from '../accessibility/preferences'

const LARGER_TEXT = 1.3

export const loginHelpOpen = signal(false)

export const createLoginHelp = () => [
	{ label: 'Texto maior', control: new Switch({ value: writable(() => textScale() > TEXT_SCALE.MINIMUM, (larger) => textScale.set(larger ? LARGER_TEXT : TEXT_SCALE.MINIMUM)) }) },
	{ label: 'Alto contraste', control: new Switch({ value: highContrast }) },
	{ label: 'Reduzir movimento', control: new Switch({ value: reduceMotion }) },
	{ label: 'Foco bem visível', control: new Switch({ value: strongFocus }) },
	{ label: 'Leitor de demonstração', control: new Switch({ value: narratorEnabled }) },
]
