import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import type { OrderDto } from '@/entities/order'
import BookingProgressPage from './BookingProgressPage'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <BookingProgressPage />
    </QueryClientProvider>,
  )
}

function makeOrder(overrides: Partial<OrderDto> = {}): OrderDto {
  return {
    id: '0199f000-0000-7000-8000-000000000111',
    status: 'PROCESSING',
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:01Z',
    basePrice: 17000,
    serviceFee: 113.9,
    totalPrice: 17113.9,
    bookingSteps: [
      {
        id: 'step-flight',
        type: 'FLIGHT',
        resourceId: 'res-flight',
        status: 'CONFIRMED',
        externalId: 'ext-1',
        price: 12000,
      },
      {
        id: 'step-hotel',
        type: 'HOTEL',
        resourceId: 'res-hotel',
        status: 'PROCESSING',
        externalId: null,
        price: 5000,
      },
    ],
    ...overrides,
  }
}

describe('Процесс бронирования', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    navigate.mockClear()
    sessionStorage.clear()
    localStorage.clear()
    window.history.replaceState({}, '', '/booking')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('предлагает вернуться к проверке при отсутствии заказа', () => {
    renderPage()
    expect(screen.getByText('Заказ не найден')).toBeInTheDocument()
    expect(screen.getByText('К проверке поездки')).toBeInTheDocument()
  })

  it('загружает реальные статусы услуг и историю с оркестратора', async () => {
    sessionStorage.setItem(
      'active-order',
      JSON.stringify({ orderId: '0199f000-0000-7000-8000-000000000111', startedAt: Date.now() }),
    )

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input)
      if (url.endsWith('/history')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'h-1',
                operationType: 'BOOK',
                status: 'CONFIRMED',
                userMessage: 'Авиабилет подтверждён',
                createdAt: '2026-12-01T10:00:01Z',
              },
            ]),
            { status: 200 },
          ),
        )
      }
      return Promise.resolve(new Response(JSON.stringify(makeOrder()), { status: 200 }))
    })

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('Подтверждён')).toBeInTheDocument()
      expect(screen.getByText('Подтверждаем')).toBeInTheDocument()
      expect(screen.getByText('Авиабилет подтверждён')).toBeInTheDocument()
    })
    expect(screen.getAllByText('Шаг 2 из 2').length).toBeGreaterThan(0)
  })

  it('показывает блок подтверждения изменения цены и отправляет confirm-price / reject-price', async () => {
    window.history.replaceState({}, '', '/booking?orderId=0199f000-0000-7000-8000-000000000111')

    const awaitingOrder = makeOrder({
      status: 'AWAITING_USER_CONFIRMATION',
      basePrice: 17000,
      serviceFee: 113.9,
      totalPrice: 17113.9,
      proposedBasePrice: 19000,
      proposedServiceFee: 127.3,
      proposedTotalPrice: 19127.3,
      userMessage: 'Поставщик изменил цену отеля.',
      bookingSteps: [
        {
          id: 'step-flight',
          type: 'FLIGHT',
          resourceId: 'res-flight',
          status: 'CONFIRMED',
          externalId: 'ext-1',
          price: 12000,
        },
        {
          id: 'step-hotel',
          type: 'HOTEL',
          resourceId: 'res-hotel',
          status: 'AWAITING_PRICE_CONFIRMATION',
          externalId: null,
          price: 5000,
          previousPrice: 5000,
          proposedPrice: 7000,
          userMessage: 'Отель подорожал с 5000 до 7000',
        },
      ],
    })

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = String(input)
      if (url.includes('/confirm-price') && init?.method === 'POST') {
        return Promise.resolve(
          new Response(JSON.stringify(makeOrder({ status: 'PROCESSING' })), { status: 202 }),
        )
      }
      if (url.endsWith('/history')) {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }))
      }
      return Promise.resolve(new Response(JSON.stringify(awaitingOrder), { status: 200 }))
    })

    renderPage()

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Подтвердите изменение цены' }),
      ).toBeInTheDocument()
    })
    expect(screen.getAllByText('7 000 ₽').length).toBeGreaterThan(0)
    expect(screen.getByText('19 127,30 ₽')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить и продолжить' }))

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/v1/orders/0199f000-0000-7000-8000-000000000111/confirm-price?async=true',
        expect.objectContaining({ method: 'POST' }),
      )
    })
  })

  it('при статусе FAILED автоматически запускает полную отмену и не показывает успех', async () => {
    window.history.replaceState({}, '', '/booking?orderId=0199f000-0000-7000-8000-000000000111')

    const failedOrder = makeOrder({
      status: 'FAILED',
      userMessage: 'Отель недоступен',
      bookingSteps: [
        {
          id: 'step-flight',
          type: 'FLIGHT',
          resourceId: 'res-flight',
          status: 'CONFIRMED',
          externalId: 'ext-1',
          price: 12000,
        },
        {
          id: 'step-hotel',
          type: 'HOTEL',
          resourceId: 'res-hotel',
          status: 'FAILED',
          externalId: null,
          price: 5000,
          userMessage: 'Номер распродан',
        },
      ],
    })

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = String(input)
      if (url.endsWith('/cancel') && init?.method === 'POST') {
        return Promise.resolve(
          new Response(JSON.stringify(makeOrder({ status: 'CANCELLED' })), { status: 200 }),
        )
      }
      if (url.endsWith('/history')) {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }))
      }
      return Promise.resolve(new Response(JSON.stringify(failedOrder), { status: 200 }))
    })

    renderPage()

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/v1/orders/0199f000-0000-7000-8000-000000000111/cancel',
        expect.objectContaining({ method: 'POST' }),
      )
    })
  })

  it('переходит на экран успеха при статусе COMPLETED', async () => {
    window.history.replaceState({}, '', '/booking?orderId=0199f000-0000-7000-8000-000000000111')

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input)
      if (url.endsWith('/history')) {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }))
      }
      return Promise.resolve(
        new Response(JSON.stringify(makeOrder({ status: 'COMPLETED' })), { status: 200 }),
      )
    })

    renderPage()

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith({
        to: '/booking/success',
        search: { orderId: '0199f000-0000-7000-8000-000000000111' },
        replace: true,
      })
    })
  })
  it('не запускает сохранённый заказ, если сервер вернул 404', async () => {
    const order = makeOrder({ status: 'NEW' })
    sessionStorage.setItem(
      'active-order',
      JSON.stringify({ orderId: order.id, order, startedAt: Date.now() }),
    )
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(
        async () => new Response('{"message":"Order not found"}', { status: 404 }),
      )
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Заказ не найден' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'К моим поездкам' })).toHaveAttribute('href', '/trips')
    expect(screen.queryByText(/Order not found/)).not.toBeInTheDocument()
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('повторно загружает заказ после недоступности сервиса', async () => {
    window.history.replaceState({}, '', '/booking?orderId=' + makeOrder().id)
    let available = false
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).endsWith('/history')) return Response.json([])
      return available ? Response.json(makeOrder()) : new Response('proxy error', { status: 503 })
    })
    renderPage()
    expect(await screen.findByText(/Сервис временно недоступен/)).toBeInTheDocument()
    available = true
    fireEvent.click(screen.getByRole('button', { name: 'Попробовать снова' }))
    expect(await screen.findByText('Бронируем поездку')).toBeInTheDocument()
  })
})
