/** «2-3 рабочих дня» → «2–3 рабочих дня»: диапазон чисел пишем через короткое тире. */
export function formatEta(eta: string): string {
  return eta.replace(/(\d)\s*-\s*(\d)/g, '$1–$2')
}
