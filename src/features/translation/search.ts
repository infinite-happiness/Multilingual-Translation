/**
 * Lowercases text and drops its diacritics, so a search for "a" also finds "ā" and "n" finds "ñ". Only the Unicode
 * combining diacritical marks are dropped, which leaves the vowel signs of Indic scripts intact.
 */
export const searchKey = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
