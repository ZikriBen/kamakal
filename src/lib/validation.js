export function validateHeight(value) {
  const v = parseFloat(value)
  if (!value || isNaN(v)) return null
  if (v > 0 && v < 3) return { error: `נראה שהזנת במטרים. התכוונת ל-${Math.round(v * 100)} ס״מ?`, suggestion: Math.round(v * 100) }
  if (v < 50) return { error: 'גובה חייב להיות לפחות 50 ס״מ' }
  if (v > 250) return { error: 'גובה לא יכול לעלות על 250 ס״מ' }
  return null
}

export function validateWeight(value) {
  const v = parseFloat(value)
  if (!value || isNaN(v)) return null
  if (v < 20) return { error: 'משקל חייב להיות לפחות 20 ק״ג' }
  if (v > 300) return { error: 'משקל לא יכול לעלות על 300 ק״ג' }
  return null
}

export function validateAge(value) {
  const v = parseFloat(value)
  if (!value || isNaN(v)) return null
  if (v < 10) return { error: 'גיל חייב להיות לפחות 10' }
  if (v > 120) return { error: 'גיל לא יכול לעלות על 120' }
  return null
}

export function validateCalories(value) {
  const v = parseFloat(value)
  if (!value || isNaN(v)) return null
  if (v < 1) return { error: 'קלוריות חייבות להיות חיוביות' }
  if (v > 10000) return { error: 'קלוריות לא יכולות לעלות על 10,000' }
  return null
}
