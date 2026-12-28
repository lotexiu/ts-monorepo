import { auditElement } from '../../accessibility/audit'
import { describeElement } from '../../accessibility/narration'

export type TReaderExample = { readonly id: string; readonly title: string; readonly lesson: string; readonly target: string; readonly bad: string; readonly good: string }

const crossIcon = (attributes = '') => `<svg width="16" height="16" viewBox="0 0 16 16"${attributes}><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2"/></svg>`

export const READER_EXAMPLES: readonly TReaderExample[] = [
	{ id: 'icon', title: 'Botão só com ícone', lesson: 'Um desenho não tem nome. O aria-label dá um.', target: 'button', bad: `<button class="btn">${crossIcon()}</button>`, good: `<button class="btn" aria-label="Fechar">${crossIcon(' aria-hidden="true"')}</button>` },
	{ id: 'field', title: 'Campo com texto ao lado', lesson: 'Estar perto na tela não liga o texto ao campo. O label liga.', target: 'input', bad: '<span class="small">Telefone</span><input class="field">', good: '<label class="small">Telefone<input class="field"></label>' },
	{ id: 'fake-button', title: 'Botão feito com div', lesson: 'O Tab não chega numa div, e o leitor não diz que dá para apertar. O verificador não percebe: só testando com o teclado.', target: '.btn', bad: '<div class="btn">Salvar</div>', good: '<button class="btn">Salvar</button>' },
	{ id: 'state', title: 'Estado só na cor', lesson: 'A cor mostra que está ligado para quem vê. O aria-pressed conta para quem ouve. O verificador também não percebe este.', target: 'button', bad: '<button class="btn" data-kind="primary">Negrito</button>', good: '<button class="btn" data-kind="primary" aria-pressed="true">Negrito</button>' },
	{ id: 'contrast', title: 'Texto apagado', lesson: 'O leitor lê os dois. Quem enxerga pouco só lê o segundo.', target: 'p', bad: '<p style="background: #ffffff; color: #b4b4b4; padding: 6px 10px">Frete grátis acima de R$ 99</p>', good: '<p style="background: #ffffff; color: #404040; padding: 6px 10px">Frete grátis acima de R$ 99</p>' },
]

export const spokenBy = (host: Element, target: string): string => {
	const element = host.querySelector(target)
	return element === null ? '' : describeElement(element)
}

export const problemsIn = (host: Element): readonly string[] => [...new Set(auditElement(host).issues.map(({ rule }) => rule.title))]

export function mountExample(host: HTMLElement, markup: string, target: string, tell: (spoken: string, problems: readonly string[]) => void): () => void {
	host.innerHTML = markup
	const measure = () => tell(spokenBy(host, target), problemsIn(host))
	const frame = requestAnimationFrame(measure)
	return () => {
		cancelAnimationFrame(frame)
		host.replaceChildren()
	}
}
