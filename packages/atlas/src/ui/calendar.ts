import type { PlainDate, TIsoWeekday } from '@lotexiu/typescript'

const DAYS_PER_WEEK = 7
const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export const WEEKDAY_NAMES: Readonly<Record<TIsoWeekday, string>> = { 1: 'seg', 2: 'ter', 3: 'qua', 4: 'qui', 5: 'sex', 6: 'sáb', 7: 'dom' }

export const monthTitle = ({ month, year }: PlainDate): string => `${MONTH_NAMES[month - 1]} de ${year}`

export const weeksOf = <Cell>(cells: readonly Cell[]): readonly (readonly Cell[])[] => Array.from({ length: Math.ceil(cells.length / DAYS_PER_WEEK) }, (_unused, week) => cells.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK))
