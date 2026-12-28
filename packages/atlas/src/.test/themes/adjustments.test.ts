import { ColorUtils, Theme } from '@lotexiu/typescript'
import type { TColor, TThemeMode, ThemeStyle } from '@lotexiu/typescript'
import { afterEach, describe, expect, it } from 'vitest'
import { liveBlurLimit, liveBlurSummary } from '../../core/quality'
import { deskTheme, selectStyle } from '../../themes/engine'
import { readAdjustments } from '../../themes/stored-adjustments'
import { DESK_STYLES } from '../../themes/styles/definitions'

const styles = DESK_STYLES.map((entry) => entry.style as ThemeStyle)
const tokensOf = (style: ThemeStyle, adjustments = {}) => new Theme<ThemeStyle>({ style, adjustments }).tokens() as Record<string, string>

function unreadable(style: ThemeStyle, mode: TThemeMode): string[] {
	const theme = new Theme<ThemeStyle>({ style, mode })
	const roles = theme.roles() as Record<string, TColor>
	return theme.checks().filter((check) => ColorUtils.contrast(roles[check.role], roles[String(check.on)]) < check.min).map((check) => check.role)
}

afterEach(() => {
	selectStyle('aurora')
	deskTheme.adjustments.set({})
})

describe('ajustes por estilo', () => {
	it('declara o desfoque da frente exatamente nos estilos que têm desfoque', () => {
		for (const style of styles) expect([style.name, 'frontBlurOnly' in style.adjustments]).toEqual([style.name, tokensOf(style)['backdrop-blur'] !== 'none'])
	})

	it('não oferece arredondamento onde os cantos são fixos', () => {
		const fixed = styles.filter((style) => !('roundness' in style.adjustments)).map((style) => style.name)
		expect(fixed.sort()).toEqual(['blueprint', 'clock', 'contour', 'cutout', 'deco', 'ink', 'pixel', 'retro', 'sketch', 'stained', 'terminal', 'vaporwave'])
	})

	it('atinge o contraste pedido em todos os estilos e modos', () => {
		for (const style of styles) {
			for (const mode of ['dark', 'light'] as const) expect([style.name, mode, unreadable(style, mode)]).toEqual([style.name, mode, []])
		}
	})

	it('só o vidro pode declarar refração', () => {
		expect(styles.filter((style) => 'refraction' in style.adjustments && style.name !== 'glass')).toEqual([])
	})

	it('vai de 0 a 1 e o meio mantém o raio padrão', () => {
		const glass = styles.find((style) => style.name === 'glass')!
		expect([0, 0.5, 1].map((roundness) => tokensOf(glass, { roundness }).radius)).toEqual(['0px', '8px', '16px'])
		expect([0, 0.5, 1].map((roundness) => tokensOf(glass, { roundness })['glass-radius'])).toEqual(['0px', '28px', '56px'])
		for (const style of styles) if ('roundness' in style.adjustments) expect(tokensOf(style).radius).toBe('8px')
	})
})

describe('limite de desfoque', () => {
	it('não limita nada até a pessoa pedir', () => {
		expect(liveBlurLimit()).toBe(Infinity)
		deskTheme.setAdjustments({ frontBlurOnly: true })
		expect(liveBlurLimit()).toBe(3)
		selectStyle('paper')
		expect(liveBlurLimit()).toBe(Infinity)
		expect(liveBlurSummary()).toBe('este estilo não usa desfoque')
	})
})

describe('ajustes guardados', () => {
	it('converte o arredondamento antigo, que ia até 2', () => {
		expect(readAdjustments(null, '{"roundness":2,"refraction":false}')).toEqual({ roundness: 1, refraction: false })
	})

	it('prefere o formato novo e ignora conteúdo inválido', () => {
		expect(readAdjustments('{"roundness":1}', '{"roundness":2}')).toEqual({ roundness: 1 })
		expect(readAdjustments('[1]', '{')).toEqual({})
	})

	it('aceita guardar ajuste que o estilo atual não declara', () => {
		selectStyle('terminal')
		deskTheme.adjustments.set(readAdjustments('{"refraction":false,"density":"compact"}', null))
		expect(deskTheme.activeAdjustments()).toEqual({ density: 'compact', animated: true })
	})
})
