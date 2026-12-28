import { EFFECTS } from '../../effects/definitions'
import type { TCanvasProgram } from '@lotexiu/dom'
import { aurora } from './aurora'
import { blueprint } from './blueprint'
import { clock } from './clock'
import { contour } from './contour'
import { deco } from './deco'
import { forest } from './forest'
import { glass } from './glass'
import { ink } from './ink'
import { ocean } from './ocean'
import { rain } from './rain'
import { sakura } from './sakura'
import { space } from './space'
import { stained } from './stained'
import { terminal } from './terminal'
import { vaporwave } from './vaporwave'

export const BACKGROUND_PROGRAMS: Readonly<Record<string, TCanvasProgram>> = { aurora, blueprint, clock, contour, deco, forest, glass, ink, ocean, rain, sakura, space, stained, terminal, vaporwave }

export const PROGRAMS = new Map<string, TCanvasProgram>([
	...Object.entries(BACKGROUND_PROGRAMS).map(([id, program]): [string, TCanvasProgram] => [`background:${id}`, program]),
	...EFFECTS.map((effect): [string, TCanvasProgram] => [`effect:${effect.id}`, effect]),
])
