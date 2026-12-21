import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { rawOrder } from './test/fixture'

const plain = (s: string | null) => (s ?? '').replace(/\s/g, ' ')

beforeEach(() => {
  window.history.replaceState(null, '', '/')
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(rawOrder), { headers: { 'Content-Type': 'application/json' } })),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('страница заявки', () => {
  it('показывает номер, статус и итог по подобранным позициям', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('853933')
    expect(screen.getByRole('heading', { name: 'Счёт готов, ждём оплату' })).toBeInTheDocument()
    expect(plain(screen.getByTestId('priced-total').textContent)).toBe('131 786,00 ₽')
  })

  it('позиция без подбора не выглядит бесплатной', async () => {
    render(<App />)
    const row = await screen.findByTestId('item-10')
    expect(row).toHaveTextContent('Ищем товар у поставщиков')
    expect(row).toHaveTextContent('Не входит в итог')
    expect(plain(row.textContent)).not.toMatch(/0,00/)
  })

  it('кнопка счёта ведёт на PDF и скачивает его', async () => {
    render(<App />)
    const card = await screen.findByTestId('invoice-card')
    const link = within(card).getByRole('link', { name: /Скачать счёт/ })
    expect(link).toHaveAttribute('href', '/materials/invoice-demo.pdf')
    expect(link).toHaveAttribute('download', 'DEMO-853933.pdf')
  })

  it('переключатель демо меняет состояние и адрес', async () => {
    render(<App />)
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(screen.getByRole('link', { name: /Оплачен, сборка/ }))
    expect(screen.getByRole('heading', { name: 'Оплата получена, собираем заказ' })).toBeInTheDocument()
    expect(window.location.search).toBe('?demo=assembling')
  })

  it('открывает состояние по ссылке', async () => {
    window.history.replaceState(null, '', '/?demo=received')
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Заявка получена' })).toBeInTheDocument()
    expect(screen.queryByTestId('priced-total')).not.toBeInTheDocument()
  })

  it('показывает понятную ошибку, если данные не загрузились', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('nope', { status: 500 })),
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Не получилось загрузить заявку')
  })
})
