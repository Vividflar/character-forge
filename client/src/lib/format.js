/** 3 -> "+3", 0 -> "+0", -1 -> "-1" (uses a real minus sign) */
export const signed = (n) => (n >= 0 ? `+${n}` : `\u2212${Math.abs(n)}`)

export const ordinalLevel = (level) => `Level ${level}`
