import { descriptionOf, nameOf, roleOf, textOf } from './names'

const ROLE_NAMES: Readonly<Record<string, string>> = {
	alert: 'alerta', alertdialog: 'diálogo de alerta', button: 'botão', checkbox: 'caixa de seleção', combobox: 'caixa de combinação', columnheader: 'cabeçalho de coluna', dialog: 'diálogo', grid: 'grade', gridcell: 'célula', group: 'grupo', heading: 'título', iframe: 'quadro', img: 'imagem', link: 'link', list: 'lista', listbox: 'caixa de listagem', listitem: 'item de lista', main: 'conteúdo principal',
	menu: 'menu', menuitem: 'item de menu', menuitemcheckbox: 'item de menu marcável', menuitemradio: 'item de menu de opção', navigation: 'navegação', option: 'opção', progressbar: 'barra de progresso', radio: 'botão de opção', radiogroup: 'grupo de opções', region: 'região', searchbox: 'campo de busca', separator: 'divisor', slider: 'controle deslizante', spinbutton: 'campo numérico', switch: 'interruptor', tab: 'aba', table: 'tabela', tablist: 'lista de abas', tabpanel: 'painel da aba', textbox: 'campo de edição', toolbar: 'barra de ferramentas',
}

const CHECKED_NAMES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
	switch: { true: 'ligado', false: 'desligado' },
	other: { true: 'marcado', false: 'não marcado', mixed: 'parcialmente marcado' },
}

const SELECTABLE_ROLES: readonly string[] = ['option', 'tab', 'gridcell', 'row', 'treeitem']
const POPUP_NAMES: Readonly<Record<string, string>> = { true: 'abre um menu', menu: 'abre um menu', listbox: 'abre uma lista', dialog: 'abre um diálogo', grid: 'abre uma grade', tree: 'abre uma árvore' }
const NAMELESS = 'sem nome'
const NAMED_ANYWAY: readonly string[] = ['alert', 'group', 'list', 'listitem', 'main', 'navigation', 'region', 'status', 'tabpanel', 'toolbar', 'separator', 'table']

function checkedState(element: Element, role: string): string | undefined {
	const native = element.matches('input:is([type="checkbox"], [type="radio"])') ? String((element as HTMLInputElement).checked) : null
	const checked = element.getAttribute('aria-checked') ?? native
	return checked === null ? undefined : (CHECKED_NAMES[role] ?? CHECKED_NAMES.other)[checked]
}

function valueState(element: Element, role: string): string | undefined {
	const written = element.getAttribute('aria-valuetext') ?? element.getAttribute('aria-valuenow')
	if (written !== null) return written
	if (element instanceof HTMLSelectElement) return element.selectedOptions[0]?.textContent?.trim()
	if (element instanceof HTMLInputElement && element.type === 'password') return element.value === '' ? 'em branco' : `${element.value.length} caracteres ocultos`
	if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) return ['checkbox', 'radio', 'button'].includes(role) ? undefined : element.value === '' ? 'em branco' : element.value
	return role === 'combobox' ? textOf(element) : undefined
}

function positionOf(element: Element, role: string): string | undefined {
	const [place, total] = [element.getAttribute('aria-posinset'), element.getAttribute('aria-setsize')]
	if (place !== null && total !== null) return `${place} de ${total}`
	const owner = { option: '[role="listbox"]', radio: '[role="radiogroup"]', tab: '[role="tablist"]', menuitem: '[role="menu"]' }[role]
	const container = owner === undefined ? null : element.closest(owner)
	if (container === null) return undefined
	const siblings = [...container.querySelectorAll(`[role="${role}"]`)]
	return siblings.length > 1 ? `${siblings.indexOf(element) + 1} de ${siblings.length}` : undefined
}

const present = (parts: readonly (string | undefined)[]): string => parts.filter((part) => part !== undefined && part !== '').join(', ')

export function describeState(element: Element): string {
	const role = roleOf(element) ?? ''
	const pressed = element.getAttribute('aria-pressed')
	const expanded = element.getAttribute('aria-expanded')
	const sorted = { ascending: 'em ordem crescente', descending: 'em ordem decrescente' }[element.getAttribute('aria-sort') ?? '']
	return present([
		checkedState(element, role),
		pressed === null ? undefined : pressed === 'true' ? 'pressionado' : 'não pressionado',
		SELECTABLE_ROLES.includes(role) && element.getAttribute('aria-selected') === 'true' ? 'selecionado' : undefined,
		expanded === null ? undefined : expanded === 'true' ? 'expandido' : 'recolhido',
		valueState(element, role),
		sorted,
		element.getAttribute('aria-invalid') === 'true' ? 'valor inválido' : undefined,
		element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true' ? 'indisponível' : undefined,
	])
}

export function describeElement(element: Element): string {
	const role = roleOf(element)
	const name = nameOf(element)
	if (role === undefined) return name || textOf(element) || 'texto sem função declarada'
	const level = role === 'heading' ? (element.getAttribute('aria-level') ?? /^H(\d)$/.exec(element.tagName)?.[1]) : undefined
	const spoken = `${ROLE_NAMES[role] ?? role}${level === undefined ? '' : ` nível ${level}`}`
	const popup = element.getAttribute('aria-haspopup')
	const missingName = NAMED_ANYWAY.includes(role) ? undefined : NAMELESS
	return present([name || missingName, spoken, describeState(element), positionOf(element, role), popup === null ? undefined : POPUP_NAMES[popup], descriptionOf(element)])
}
