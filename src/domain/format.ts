/** «2-3 рабочих дня» → «2–3 рабочих дня»: диапазон чисел пишем через короткое тире. */
export function formatEta(eta: string): string {
  return eta.replace(/(\d)\s*-\s*(\d)/g, '$1–$2')
}

/** «1 позиция», «2 позиции», «9 позиций». */
export function pluralPositions(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  // неразрывный пробел, чтобы число не отрывалось от слова при переносе
  if (mod10 === 1 && mod100 !== 11) return `${n} позиция`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} позиции`
  return `${n} позиций`
}

const qty = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 })

/** 8 → «8», 12.5 → «12,5»: количество в снабжении бывает дробным (метры, килограммы). */
export function formatQuantity(quantity: number): string {
  return qty.format(quantity)
}

/** «ООО Учебный покупатель» → «УП»: организационную форму в инициалы не берём. */
export function initials(name: string): string {
  const words = name
    .replace(/["«»]/g, '')
    .split(/\s+/)
    .filter((w) => w && !/^(ООО|АО|ПАО|ЗАО|ОАО|ИП)$/i.test(w))
  return words
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
}
