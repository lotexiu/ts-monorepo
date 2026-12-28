import { FocusUtils } from '@lotexiu/dom'
import { Color, ColorUtils } from '@lotexiu/typescript'
import { CONTROL_ROLES, nameOf, referencedElements, roleOf } from './names'

export type TAuditRule = {
	readonly id: string
	readonly title: string
	readonly why: string
	readonly fix: string
	readonly criterion: string
	readonly serious: boolean
}

export type TAuditIssue = { readonly rule: TAuditRule; readonly element: Element; readonly detail: string }

export type TAuditReport = { readonly issues: readonly TAuditIssue[]; readonly examined: number; readonly texts: number; readonly unmeasured: number }

type TSurface = { readonly color: Color; readonly opacity: number }

const RULES = {
	name: { id: 'name', title: 'Controle sem nome', why: 'O leitor de tela só diz “botão” ou “campo”, sem dizer para que serve.', fix: 'Escreva um texto dentro do controle, um rótulo ligado a ele ou um aria-label.', criterion: 'WCAG 4.1.2', serious: true },
	groupName: { id: 'groupName', title: 'Grupo sem nome', why: 'As opções são lidas soltas, sem a pergunta que elas respondem.', fix: 'Ponha aria-label ou aria-labelledby no grupo.', criterion: 'WCAG 1.3.1', serious: false },
	image: { id: 'image', title: 'Imagem sem descrição', why: 'Quem não vê a imagem nem fica sabendo que ela existe.', fix: 'Descreva no alt, ou use alt vazio se ela só enfeita.', criterion: 'WCAG 1.1.1', serious: true },
	contrast: { id: 'contrast', title: 'Texto com pouco contraste', why: 'O texto se mistura com o fundo para quem enxerga pouco ou está no sol.', fix: 'Aumente a diferença de claridade: 4,5 para texto comum, 3 para texto grande.', criterion: 'WCAG 1.4.3', serious: true },
	keyboard: { id: 'keyboard', title: 'Clicável só com o mouse', why: 'O Tab não chega aqui, então quem usa só o teclado fica de fora.', fix: 'Use button ou a; em último caso, role e tabindex com Enter e Espaço.', criterion: 'WCAG 2.1.1', serious: true },
	target: { id: 'target', title: 'Alvo pequeno demais', why: 'Difícil de acertar com tremor nas mãos ou com o dedo.', fix: 'Dê pelo menos 24 por 24 pixels, ou afaste dos vizinhos.', criterion: 'WCAG 2.5.8', serious: false },
	nested: { id: 'nested', title: 'Controle dentro de controle', why: 'O leitor junta os dois num só e o de dentro some.', fix: 'Ponha os dois lado a lado, não um dentro do outro.', criterion: 'WCAG 4.1.2', serious: true },
	hiddenFocus: { id: 'hiddenFocus', title: 'Foco em conteúdo escondido', why: 'O Tab para num elemento que o leitor de tela não anuncia.', fix: 'Troque aria-hidden por inert, ou tire o elemento da ordem do Tab.', criterion: 'WCAG 4.1.2', serious: true },
	reference: { id: 'reference', title: 'Referência para o nada', why: 'O atributo aponta para um id que não existe e é ignorado.', fix: 'Corrija o id ou tire o atributo.', criterion: 'WCAG 1.3.1', serious: false },
	duplicate: { id: 'duplicate', title: 'Id repetido', why: 'Rótulos e descrições podem ser ligados ao elemento errado.', fix: 'Gere um id por elemento.', criterion: 'WCAG 4.1.2', serious: false },
	order: { id: 'order', title: 'Ordem do Tab forçada', why: 'tabindex maior que zero fura a fila e o foco pula pela tela.', fix: 'Use 0 e ponha os elementos na ordem certa no documento.', criterion: 'WCAG 2.4.3', serious: false },
	heading: { id: 'heading', title: 'Nível de título pulado', why: 'Quem navega pelos títulos acha que perdeu um trecho.', fix: 'Desça um nível por vez: depois de h1 vem h2.', criterion: 'WCAG 1.3.1', serious: false },
	orphan: { id: 'orphan', title: 'Peça fora do conjunto', why: 'Opção, aba ou item de menu só faz sentido dentro do grupo certo.', fix: 'Ponha dentro de listbox, radiogroup, tablist ou menu.', criterion: 'WCAG 1.3.1', serious: true },
} as const satisfies Readonly<Record<string, TAuditRule>>

export const AUDIT_RULES: readonly TAuditRule[] = Object.values(RULES)

const NAMED_GROUPS: ReadonlySet<string> = new Set(['radiogroup', 'listbox', 'tablist', 'dialog', 'alertdialog', 'menu', 'grid', 'toolbar', 'iframe'])
const OWNERS: Readonly<Record<string, string>> = { option: '[role="listbox"], select, datalist', radio: '[role="radiogroup"]', tab: '[role="tablist"]', menuitem: '[role="menu"], [role="menubar"], [role="group"]', menuitemcheckbox: '[role="menu"], [role="group"]' }
const REFERENCES = ['aria-labelledby', 'aria-describedby', 'aria-activedescendant'] as const
const NESTED_SELECTOR = ':is(button, a[href], [role="button"], [role="option"], [role="tab"]) :is(button, a[href], input, select, textarea, [role="button"], [role="slider"], [role="switch"])'
const EXEMPT_SELECTOR = '[data-audit-ignore], .style-preview, [inert]'
const REACHABLE_SELECTOR = 'button, a[href], input, select, textarea, label, summary, [tabindex], [role="option"], [role="menuitem"], [role="menuitemcheckbox"], [role="tab"], [role="radio"], iframe'
const LAYER_SELECTOR = '.window, .popup, .taskbar, .desk-surface, [role="dialog"]'
const MINIMUM_TARGET = 24
const LARGE_TEXT = 24
const LARGE_BOLD_TEXT = 18.66
const BOLD = 700
const CONTRAST = { COMMON: 4.5, LARGE: 3 } as const
const ROUNDING = 0.05
const MAXIMUM_DETAIL = 60

const parsedColors = new Map<string, Color | undefined>()

function parseColor(text: string): Color | undefined {
	if (parsedColors.has(text)) return parsedColors.get(text)
	let color: Color | undefined
	try {
		color = new Color(text).to('srgb')
	} catch {
		color = undefined
	}
	parsedColors.set(text, color)
	return color
}

export function layOver(front: Color, back: Color): Color {
	const mixed = front.coords.map((channel, index) => (channel ?? 0) * front.alpha + (back.coords[index] ?? 0) * (1 - front.alpha))
	return new Color('srgb', [mixed[0], mixed[1], mixed[2]], 1)
}

const isShown = (element: Element): boolean => (typeof element.checkVisibility === 'function' ? element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : element.getClientRects().length > 0)

const isClippedAway = (element: Element): boolean => element.closest('.visually-hidden') !== null

const isDisabled = (element: Element): boolean => element.closest(':disabled, [aria-disabled="true"]') !== null

function surfaceBehind(element: Element): TSurface | undefined {
	const layers: Color[] = []
	let opacity = 1
	for (let current: Element | null = element; current !== null; current = current.parentElement) {
		const style = getComputedStyle(current)
		opacity *= Number(style.opacity)
		if (style.backgroundImage !== 'none') return undefined
		const color = parseColor(style.backgroundColor)
		if (color === undefined) return undefined
		if (color.alpha > 0) layers.push(color)
		if (color.alpha === 1) return { color: layers.reduceRight((back, front) => layOver(front, back)), opacity }
	}
	return undefined
}

export function contrastOf(element: Element): number | undefined {
	const surface = surfaceBehind(element)
	const ink = parseColor(getComputedStyle(element).color)
	if (surface === undefined || ink === undefined || ink.alpha === 0) return undefined
	const faded = new Color('srgb', ink.coords, ink.alpha * surface.opacity)
	return ColorUtils.contrast(layOver(faded, surface.color), surface.color)
}

function minimumContrast(element: Element): number {
	const style = getComputedStyle(element)
	const size = Number.parseFloat(style.fontSize)
	const isLarge = size >= LARGE_TEXT || (size >= LARGE_BOLD_TEXT && Number(style.fontWeight) >= BOLD)
	return isLarge ? CONTRAST.LARGE : CONTRAST.COMMON
}

const writesText = (element: Element): boolean => [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '')

const shorten = (text: string): string => (text.length > MAXIMUM_DETAIL ? `${text.slice(0, MAXIMUM_DETAIL - 1)}…` : text)

const decimal = (value: number): string => value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function nameForPeople(element: Element): string {
	const written = nameOf(element) || (element.textContent ?? '').replace(/\s+/g, ' ').trim()
	const place = element.id === '' ? element.classList.item(0) : null
	return shorten(written === '' ? `${element.tagName.toLowerCase()}${place === null ? '' : `.${place}`}` : `“${written}”`)
}

function auditTargets(controls: readonly Element[], report: (rule: TAuditRule, element: Element, detail: string) => void): void {
	const boxes = controls.filter((control) => getComputedStyle(control).display !== 'inline').map((element) => ({ element, box: element.getBoundingClientRect(), layer: element.closest(LAYER_SELECTOR) }))
	const centerOf = (box: DOMRect) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 })
	for (const { element, box, layer } of boxes) {
		if (box.width === 0 || Math.min(box.width, box.height) >= MINIMUM_TARGET) continue
		const center = centerOf(box)
		const isCrowded = boxes.some((other) => {
			if (other.layer !== layer || other.element === element || other.element.contains(element) || element.contains(other.element) || other.box.width === 0) return false
			const near = { x: Math.max(other.box.left, Math.min(center.x, other.box.right)), y: Math.max(other.box.top, Math.min(center.y, other.box.bottom)) }
			return Math.hypot(near.x - center.x, near.y - center.y) < MINIMUM_TARGET / 2
		})
		if (isCrowded) report(RULES.target, element, `${Math.round(box.width)} por ${Math.round(box.height)} pixels`)
	}
}

function auditHeadings(shown: readonly Element[], report: (rule: TAuditRule, element: Element, detail: string) => void): void {
	const levels = new Map<Element | null, number>()
	for (const element of shown) {
		if (roleOf(element) !== 'heading') continue
		const level = Number(element.getAttribute('aria-level') ?? element.tagName.slice(1))
		const section = element.closest('[role="dialog"], [role="alertdialog"], body')
		const previous = levels.get(section)
		if (previous !== undefined && level > previous + 1) report(RULES.heading, element, `de h${previous} para h${level}`)
		levels.set(section, level)
	}
}

function auditDuplicates(root: Element, report: (rule: TAuditRule, element: Element, detail: string) => void): void {
	const seen = new Set<string>()
	for (const element of root.querySelectorAll('[id]')) {
		if (element.closest(EXEMPT_SELECTOR) !== null || element.closest('svg') !== null) continue
		if (seen.has(element.id)) report(RULES.duplicate, element, element.id)
		seen.add(element.id)
	}
}

export function auditElement(root: Element): TAuditReport {
	const issues: TAuditIssue[] = []
	const report = (rule: TAuditRule, element: Element, detail: string) => void issues.push({ rule, element, detail })
	const isExempt = (element: Element) => {
		const exemption = element.closest(EXEMPT_SELECTOR)
		return exemption !== null && exemption !== root && !exemption.contains(root)
	}
	const shown = [root, ...root.querySelectorAll('*')].filter((element) => !isExempt(element) && isShown(element))
	const spoken = shown.filter((element) => element.closest('[aria-hidden="true"]') === null)
	const controls = spoken.filter((element) => CONTROL_ROLES.has(roleOf(element) ?? '') && !isDisabled(element))
	let [texts, unmeasured] = [0, 0]
	for (const element of spoken) {
		const role = roleOf(element) ?? ''
		const owner = OWNERS[role]
		if (CONTROL_ROLES.has(role) && role !== 'listbox' && nameOf(element) === '') report(RULES.name, element, role)
		else if (NAMED_GROUPS.has(role) && nameOf(element) === '') report(RULES.groupName, element, role)
		if (owner !== undefined && element.hasAttribute('role') && element.closest(owner) === null) report(RULES.orphan, element, role)
		if (element.matches('img:not([alt])') && nameOf(element) === '' && role !== 'presentation' && role !== 'none') report(RULES.image, element, (element as HTMLImageElement).src.slice(0, MAXIMUM_DETAIL))
		if (role === 'img' && !element.matches('img') && nameOf(element) === '') report(RULES.image, element, element.tagName.toLowerCase())
		for (const attribute of REFERENCES) {
			const wanted = element.getAttribute(attribute)?.split(/\s+/).filter((identifier) => identifier !== '').length ?? 0
			if (wanted > referencedElements(element, attribute).length) report(RULES.reference, element, `${attribute}="${element.getAttribute(attribute)}"`)
		}
		if (Number(element.getAttribute('tabindex')) > 0) report(RULES.order, element, `tabindex ${element.getAttribute('tabindex')}`)
		if (element.matches(NESTED_SELECTOR)) report(RULES.nested, element, `dentro de ${nameForPeople(element.parentElement?.closest('button, a[href], [role]') ?? root)}`)
		if (element instanceof HTMLElement && getComputedStyle(element).cursor === 'pointer' && element.closest(REACHABLE_SELECTOR) === null && !isInheritedCursor(element)) report(RULES.keyboard, element, 'parece um botão, mas o Tab não chega')
		if (!writesText(element) || isDisabled(element) || isClippedAway(element) || element.closest('svg') !== null) continue
		texts += 1
		const contrast = contrastOf(element)
		const minimum = minimumContrast(element)
		if (contrast === undefined) unmeasured += 1
		else if (contrast + ROUNDING < minimum) report(RULES.contrast, element, `${decimal(contrast)}, e o mínimo é ${decimal(minimum)}`)
	}
	for (const container of shown.filter((element) => element.getAttribute('aria-hidden') === 'true')) {
		for (const element of FocusUtils.tabbables(container)) if (isShown(element)) report(RULES.hiddenFocus, element, 'dentro de aria-hidden')
	}
	auditTargets(controls, report)
	auditHeadings(spoken, report)
	auditDuplicates(root, report)
	return { issues, examined: shown.length, texts, unmeasured }
}

const isInheritedCursor = (element: Element): boolean => element.parentElement !== null && getComputedStyle(element.parentElement).cursor === 'pointer'
