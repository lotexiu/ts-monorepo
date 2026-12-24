import { Theme } from '@lotexiu/typescript'
import type { ThemeStyle, TThemeMode } from '@lotexiu/typescript'
import { PROGRAMS } from '../../render/programs/registry'
import { drawPicture } from '../../render/picture'
import { requestPicture } from '../../render/picture-client'
import { ORIGINAL_ACCENT } from '../../themes/accent'
import { backdropOf, frameMarkup } from '../../themes/backdrops'
import type { TStyleInfo } from '../../themes/types'
import { iconMarkup } from '../../ui/icons'

export const INITIAL_PREVIEW_COUNT = 3
export const PREVIEW_HEIGHT = 150

const PICTURE_SIZE = { width: 480, height: 300 }

let sharedSheet: CSSStyleSheet | undefined

function readRules(sheet: CSSStyleSheet): string {
	try {
		return [...sheet.cssRules].filter((rule) => !(rule instanceof CSSImportRule)).map((rule) => rule.cssText).join('\n')
	} catch {
		return ''
	}
}

function pageStyles(): CSSStyleSheet {
	if (sharedSheet === undefined) {
		sharedSheet = new CSSStyleSheet()
		sharedSheet.replaceSync([...document.styleSheets].map(readRules).join('\n'))
	}
	return sharedSheet
}

const PREVIEW_MARKUP = `
	<div class="preview-backdrop"></div>
	<div class="window" style="left: 18px; top: 22px; right: 18px; bottom: 20px" data-active="">
		<div class="preview-frame" style="display: contents"></div>
		<div class="titlebar" style="cursor: default"><span class="window-title">${iconMarkup('Folder', 14)} Janela</span></div>
		<div class="window-body">
			<span class="btn" data-kind="primary" data-size="small">${iconMarkup('Sparkles', 12)} Ação</span>
			<span class="btn" data-size="small">Outra</span>
			<span class="badge">badge</span>
		</div>
	</div>`

function createStage(style: ThemeStyle, mode: TThemeMode): HTMLElement {
	const tokens = new Theme<ThemeStyle>({ style, mode }).tokens() as Record<string, string>
	const stage = document.createElement('div')
	stage.className = 'style-preview'
	Object.assign(stage.dataset, { style: style.name, mode, animated: 'false' })
	Object.entries({ ...tokens, ...ORIGINAL_ACCENT }).forEach(([name, value]) => stage.style.setProperty(`--${name}`, value))
	Object.assign(stage.style, { height: `${PREVIEW_HEIGHT}px`, background: tokens.bg, color: 'var(--text)', borderRadius: 'var(--radius)', fontFamily: tokens.font })
	stage.innerHTML = PREVIEW_MARKUP
	return stage
}

export function mountPreview(host: HTMLElement, style: ThemeStyle, mode: TThemeMode): () => void {
	const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
	const info = style.components as TStyleInfo
	const stage = createStage(style, mode)
	root.adoptedStyleSheets = [pageStyles()]
	root.replaceChildren(stage)
	const backdropHost = stage.querySelector<HTMLElement>('.preview-backdrop')
	const frameHost = stage.querySelector<HTMLElement>('.preview-frame')
	const stopBackdrop = backdropHost === null ? undefined : mountBackdrop(backdropHost, info.backdrop, mode)
	const window = frameHost?.parentElement ?? undefined
	const frame = window === undefined ? undefined : frameMarkup(info.frame, window.offsetWidth, window.offsetHeight, `preview-${info.id}`)
	if (frameHost !== null && window !== undefined && frame !== undefined) {
		frameHost.innerHTML = frame
		window.dataset.framed = ''
	}
	return () => {
		stopBackdrop?.()
		stage.remove()
	}
}

function mountBackdrop(host: HTMLElement, identifier: string | undefined, mode: TThemeMode): () => void {
	const backdrop = backdropOf(identifier, mode)
	let disposed = false
	if (backdrop?.kind === 'markup') host.innerHTML = backdrop.markup
	if (backdrop?.kind === 'canvas') {
		const canvas = host.ownerDocument.createElement('canvas')
		Object.assign(canvas, PICTURE_SIZE)
		canvas.className = 'preview-picture'
		if (backdrop.wrapperClass !== undefined) host.classList.add(backdrop.wrapperClass)
		if (backdrop.opacity !== undefined) canvas.style.opacity = String(backdrop.opacity)
		host.append(canvas)
		requestPicture(backdrop.program, mode, PICTURE_SIZE).then((picture) => {
			if (disposed) return
			const context = canvas.getContext('2d')
			if (context === null) return
			if (picture !== undefined) context.drawImage(picture, 0, 0)
			else drawPicture(context, PROGRAMS.get(backdrop.program), mode, PICTURE_SIZE)
		})
	}
	return () => {
		disposed = true
		if (backdrop?.kind === 'canvas' && backdrop.wrapperClass !== undefined) host.classList.remove(backdrop.wrapperClass)
		host.replaceChildren()
	}
}
