const LONG_WORD = /\p{L}{10,}/gu
const SYLLABLE_START = /(?<=\p{L}{3})(?=(?:[bcdfgptv][lr]|[cln]h|[bcdfghjklmnpqrstvwxzç])[aeiouáàâãéêíóôõúü]\p{L})(?<![bcdfgptv](?=[lr])|[cln](?=h))/giu
const SOFT_HYPHEN = '\u00AD'

export const breakableLabel = (label: string): string => label.replace(LONG_WORD, (word) => word.replace(SYLLABLE_START, SOFT_HYPHEN))
