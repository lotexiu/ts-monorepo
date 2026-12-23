import { EFFECTS } from '../../effects/definitions'
import type { TCanvasProgram } from '@lotexiu/dom'
import { aurora } from './aurora'
import { blueprint } from './blueprint'
import { glass } from './glass'
import { ocean } from './ocean'
import { sakura } from './sakura'
import { space } from './space'
import { terminal } from './terminal'

export const BACKGROUND_PROGRAMS: Readonly<Record<string, TCanvasProgram>> = { aurora, blueprint, glass, ocean, sakura, space, terminal }

export const PROGRAMS = new Map<string, TCanvasProgram>([
	...Object.entries(BACKGROUND_PROGRAMS).map(([id, program]): [string, TCanvasProgram] => [`background:${id}`, program]),
	...EFFECTS.map((effect): [string, TCanvasProgram] => [`effect:${effect.id}`, effect]),
])
