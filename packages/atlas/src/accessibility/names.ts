const IMPLICIT_ROLES: readonly (readonly [selector: string, role: string])[] = [
	['a[href], area[href]', 'link'],
	['button, summary, input:is([type="button"], [type="submit"], [type="reset"], [type="image"], [type="color"], [type="file"])', 'button'],
	['input[type="checkbox"]', 'checkbox'],
	['input[type="radio"]', 'radio'],
	['input[type="range"]', 'slider'],
	['input[type="number"]', 'spinbutton'],
	['input[type="search"]', 'searchbox'],
	['input[list], select:not([multiple], [size])', 'combobox'],
	['select', 'listbox'],
	['option', 'option'],
	['input:not([type="hidden"]), textarea, [contenteditable=""], [contenteditable="true"]', 'textbox'],
	['img, svg[aria-label], svg[aria-labelledby]', 'img'],
	['h1, h2, h3, h4, h5, h6', 'heading'],
	['nav', 'navigation'],
	['main', 'main'],
	['aside', 'complementary'],
	['dialog', 'dialog'],
	['progress', 'progressbar'],
	['table', 'table'],
	['th', 'columnheader'],
	['td', 'cell'],
	['ul, ol', 'list'],
	['li', 'listitem'],
	['iframe', 'iframe'],
]

const NAMED_BY_CONTENT: ReadonlySet<string> = new Set(['button', 'cell', 'checkbox', 'columnheader', 'gridcell', 'heading', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'radio', 'row', 'rowheader', 'switch', 'tab', 'tooltip', 'treeitem'])

export const CONTROL_ROLES: ReadonlySet<string> = new Set(['button', 'checkbox', 'combobox', 'link', 'listbox', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'radio', 'searchbox', 'slider', 'spinbutton', 'switch', 'tab', 'textbox', 'treeitem'])

const tidy = (text: string): string => text.replace(/[\s\u00AD\u200B]+/g, (blank) => (/\s/.test(blank) ? ' ' : '')).trim()

function isIgnored(element: Element): boolean {
	if (element.getAttribute('aria-hidden') === 'true' || element.matches('script, style, template')) return true
	const style = getComputedStyle(element)
	return style.display === 'none' || (style.visibility === 'hidden' && element.parentElement !== null && getComputedStyle(element.parentElement).visibility !== 'hidden')
}

export function roleOf(element: Element): string | undefined {
	const declared = element.getAttribute('role')?.trim().split(/\s+/)[0]
	if (declared !== undefined && declared !== '') return declared
	return IMPLICIT_ROLES.find(([selector]) => element.matches(selector))?.[1]
}

export function referencedElements(element: Element, attribute: string): readonly Element[] {
	const identifiers = element.getAttribute(attribute)?.split(/\s+/).filter((identifier) => identifier !== '') ?? []
	return identifiers.map((identifier) => element.ownerDocument.getElementById(identifier)).filter((found) => found !== null)
}

const pseudoText = (element: Element): string => (element.matches('svg') ? (element.querySelector(':scope > title')?.textContent ?? '') : '')

export function textOf(element: Element, skipped?: Element): string {
	const parts = [...element.childNodes].map((node) => {
		if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
		if (!(node instanceof Element) || node === skipped || isIgnored(node)) return ''
		const own = ownName(node)
		const inner = own === '' ? textOf(node, skipped) : own
		return /^(?:block|flex|grid|list-item|table)/.test(getComputedStyle(node).display) ? ` ${inner} ` : inner
	})
	return tidy(`${pseudoText(element)} ${parts.join('')}`)
}

function ownName(element: Element): string {
	const label = tidy(element.getAttribute('aria-label') ?? '')
	if (label !== '') return label
	return element.matches('img, area, input[type="image"]') ? tidy(element.getAttribute('alt') ?? '') : ''
}

function labelTextOf(element: Element): string {
	const labels = (element as HTMLInputElement).labels
	return labels === null || labels === undefined ? '' : tidy([...labels].map((label) => textOf(label, element)).join(' '))
}

export function nameOf(element: Element): string {
	const referenced = tidy(referencedElements(element, 'aria-labelledby').map((source) => ownName(source) || textOf(source)).join(' '))
	if (referenced !== '') return referenced
	const own = ownName(element) || labelTextOf(element)
	if (own !== '') return own
	if (element.matches('input:is([type="button"], [type="submit"], [type="reset"])')) return tidy((element as HTMLInputElement).value)
	const written = NAMED_BY_CONTENT.has(roleOf(element) ?? '') || element.matches('svg') ? textOf(element) : ''
	return written || tidy(element.getAttribute('title') ?? '') || tidy(element.getAttribute('placeholder') ?? '')
}

export function descriptionOf(element: Element): string {
	const described = tidy(referencedElements(element, 'aria-describedby').map((source) => textOf(source)).join(' ')) || tidy(element.getAttribute('aria-description') ?? '')
	if (described !== '') return described
	const title = tidy(element.getAttribute('title') ?? '')
	return title === nameOf(element) ? '' : title
}
