/** A count with its noun, for example "1 translation" or "3 translations". */
export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
