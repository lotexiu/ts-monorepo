import { computed, Select, signal } from '@lotexiu/typescript'
import { AUDIT_RULES, auditElement, nameForPeople } from '../../accessibility/audit'
import type { TAuditIssue, TAuditReport, TAuditRule } from '../../accessibility/audit'
import { bringWindowOf, showFocusOrder } from '../../accessibility/pointing'
import { desk } from '../../core/desk'

export const WHOLE_DESK = 'desk'

const OWN_APP = 'acessibilidade'
const ISSUES_SHOWN = 6

export type TIssueGroup = { readonly rule: TAuditRule; readonly shown: readonly { readonly issue: TAuditIssue; readonly name: string }[]; readonly hidden: number; readonly count: number }

export type TCheckup = { readonly place: string; readonly report: TAuditReport; readonly groups: readonly TIssueGroup[]; readonly passed: readonly TAuditRule[] }

export const checkupPlace = signal<string | undefined>(WHOLE_DESK)
export const checkup = signal<TCheckup | undefined>(undefined)

export const checkupPlaces = computed(() => [
	{ value: WHOLE_DESK, label: 'A mesa inteira' },
	...desk
		.windows()
		.filter(({ data, frame }) => data.app.id !== OWN_APP && frame.state() !== 'minimized')
		.map(({ id, data }) => ({ value: id, label: `Janela ${data.app.title}` })),
])

export const createPlaceSelect = () => new Select<unknown, string>({ items: checkupPlaces, value: checkupPlace })

function chosenElement(): { readonly element: Element; readonly label: string } {
	const place = checkupPlaces().find(({ value }) => value === checkupPlace())
	const managed = place === undefined || place.value === WHOLE_DESK ? undefined : desk.get(place.value)
	const element = managed === undefined ? null : document.getElementById(managed.frame.id)
	if (place === undefined || element === null) return { element: document.body, label: checkupPlaces()[0].label }
	return { element, label: place.label }
}

export function groupIssues(issues: readonly TAuditIssue[]): readonly TIssueGroup[] {
	return AUDIT_RULES.map((rule) => ({ rule, found: issues.filter((issue) => issue.rule.id === rule.id) }))
		.filter(({ found }) => found.length > 0)
		.sort((first, second) => Number(second.rule.serious) - Number(first.rule.serious) || second.found.length - first.found.length)
		.map(({ rule, found }) => ({ rule, count: found.length, hidden: Math.max(0, found.length - ISSUES_SHOWN), shown: found.slice(0, ISSUES_SHOWN).map((issue) => ({ issue, name: nameForPeople(issue.element) })) }))
}

export function runCheckup(): void {
	const { element, label } = chosenElement()
	const report = auditElement(element)
	const broken = new Set(report.issues.map(({ rule }) => rule.id))
	checkup.set({ place: label, report, groups: groupIssues(report.issues), passed: AUDIT_RULES.filter(({ id }) => !broken.has(id)) })
}

const counted = (amount: number, single: string, several: string): string => `${amount.toLocaleString('pt-BR')} ${amount === 1 ? single : several}`

export function summaryOf({ place, report }: TCheckup): string {
	const looked = `${counted(report.examined, 'elemento visto', 'elementos vistos')}, ${counted(report.texts, 'texto medido', 'textos medidos')}`
	const unmeasured = report.unmeasured === 0 ? '' : `; em ${counted(report.unmeasured, 'texto', 'textos')} o fundo é imagem e o contraste não dá para medir`
	const found = report.issues.length === 0 ? 'nenhum problema achado' : counted(report.issues.length, 'problema achado', 'problemas achados')
	return `${place}: ${found}. ${looked}${unmeasured}.`
}

export function revealFocusOrder(): void {
	const { element } = chosenElement()
	bringWindowOf(element)
	requestAnimationFrame(() => showFocusOrder(element))
}
