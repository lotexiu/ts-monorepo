import { signal } from '@lotexiu/typescript'
import { panelPosition } from '../core/panel'
import { describeElement, describeState } from './narration'
import { nameOf, referencedElements, roleOf, textOf } from './names'
import { createOverlay, whileOn } from './overlay'
import { narratorEnabled, narratorRate, narratorSpeaks } from './preferences'

const KEPT_PHRASES = 40
const STATE_ATTRIBUTES: readonly string[] = ['aria-checked', 'aria-pressed', 'aria-expanded', 'aria-selected', 'aria-valuenow', 'aria-valuetext', 'aria-invalid', 'aria-sort']
const ACTIVE_ATTRIBUTE = 'aria-activedescendant'
const LIVE_SELECTOR = '[role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]'
const CONTEXT_ROLES: readonly string[] = ['dialog', 'alertdialog', 'radiogroup', 'tablist', 'toolbar', 'navigation', 'menu', 'listbox', 'grid', 'group', 'region']
const PASSWORD_SELECTOR = 'input[type="password"]'
const LANGUAGE = 'pt-BR'

export const narratorLog = signal<readonly string[]>([])

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function quiet(): void {
	if (canSpeak) window.speechSynthesis.cancel()
}

export function speak(phrase: string): void {
	if (!canSpeak) return
	quiet()
	const speech = new SpeechSynthesisUtterance(phrase)
	speech.lang = LANGUAGE
	speech.rate = narratorRate()
	window.speechSynthesis.speak(speech)
}

export function narrate(phrase: string): void {
	if (phrase === '') return
	narratorLog.set([phrase, ...narratorLog()].slice(0, KEPT_PHRASES))
	if (narratorSpeaks()) speak(phrase)
}

function contextsOf(element: Element): readonly Element[] {
	const contexts: Element[] = []
	for (let current = element.parentElement; current !== null; current = current.parentElement) {
		if (CONTEXT_ROLES.includes(roleOf(current) ?? '') && nameOf(current) !== '') contexts.unshift(current)
	}
	return contexts
}

function describeArrival(element: Element, previous: Element | undefined): string {
	const entered = contextsOf(element).filter((context) => previous === undefined || !context.contains(previous))
	return [...entered.map(describeElement), describeElement(element)].join('; ')
}

function followPage(): () => void {
	let previous: Element | undefined
	const spokenNow = new Set<string>()
	const sayOnce = (phrase: string) => {
		if (phrase === '' || spokenNow.has(phrase)) return
		spokenNow.add(phrase)
		queueMicrotask(() => spokenNow.delete(phrase))
		narrate(phrase)
	}
	const activeItemOf = (element: Element): Element | undefined => referencedElements(element, ACTIVE_ATTRIBUTE)[0]
	const noticeFocus = (event: FocusEvent) => {
		if (!(event.target instanceof Element) || event.target === document.body) return
		sayOnce(describeArrival(event.target, previous))
		previous = event.target
	}
	const noticeTyping = (event: Event) => {
		if (!(event instanceof InputEvent) || !(event.target instanceof Element)) return
		if (event.data === null) sayOnce(event.inputType.startsWith('delete') ? 'apagado' : '')
		else sayOnce(event.target.matches(PASSWORD_SELECTOR) ? 'caractere oculto' : event.data === ' ' ? 'espaço' : event.data)
	}
	const noticeState = (target: Element, attribute: string) => {
		const focused = document.activeElement
		if (focused === null) return
		if (attribute === ACTIVE_ATTRIBUTE && target === focused) {
			const item = activeItemOf(target)
			if (item !== undefined) sayOnce(describeElement(item))
		} else if (target === focused || target === activeItemOf(focused)) sayOnce(describeState(target))
	}
	const noticeLive = (mutations: readonly MutationRecord[]) => {
		const regions = new Map<Element, string[]>()
		for (const { target, addedNodes, type } of mutations) {
			if (type === 'attributes') continue
			const region = (target instanceof Element ? target : target.parentElement)?.closest(LIVE_SELECTOR)
			if (region === null || region === undefined) continue
			const added = [...addedNodes].filter((node) => node instanceof Element).map((node) => textOf(node))
			regions.set(region, [...(regions.get(region) ?? []), ...added])
		}
		regions.forEach((added, region) => sayOnce(added.length > 0 ? added.join('. ') : textOf(region)))
	}
	const observer = new MutationObserver((mutations) => {
		for (const { type, target, attributeName } of mutations) if (type === 'attributes' && target instanceof Element && attributeName !== null) noticeState(target, attributeName)
		noticeLive(mutations)
	})
	const quietOnControl = (event: KeyboardEvent) => {
		if (event.key === 'Control') quiet()
	}
	document.addEventListener('focusin', noticeFocus)
	document.addEventListener('input', noticeTyping, true)
	document.addEventListener('keydown', quietOnControl, true)
	observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...STATE_ATTRIBUTES, ACTIVE_ATTRIBUTE] })
	return () => {
		observer.disconnect()
		document.removeEventListener('focusin', noticeFocus)
		document.removeEventListener('input', noticeTyping, true)
		document.removeEventListener('keydown', quietOnControl, true)
		quiet()
	}
}

function showNarrator(): () => void {
	const layer = createOverlay('narrator')
	const heading = document.createElement('small')
	const phrase = document.createElement('p')
	heading.textContent = 'O leitor de tela diria'
	layer.append(heading, phrase)
	const draw = () => {
		phrase.textContent = narratorLog()[0] ?? 'Aperte Tab ou F6 para andar pela mesa.'
	}
	const place = () => {
		layer.dataset.edge = panelPosition() === 'top' ? 'bottom' : 'top'
	}
	draw()
	place()
	const stops = [narratorLog.subscribe(draw), panelPosition.subscribe(place), followPage()]
	return () => {
		stops.forEach((stop) => stop())
		layer.remove()
	}
}

export const installNarrator = (): (() => void) => whileOn(narratorEnabled, showNarrator)
