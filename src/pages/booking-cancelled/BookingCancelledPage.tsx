import { getReselection } from './reselection'
import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useOrderHistoryQuery, useOrderQuery, type BookingStepDto } from '@/entities/order'
import {
  readStoredBookingById,
  resolveActiveOrderId,
  updateStoredOrderSnapshot,
} from '@/pages/booking-progress/bookingData'
import { BookingStepCard } from '@/pages/booking-progress/BookingStepCard'
import { OrderHistoryList } from '@/pages/booking-progress/OrderHistoryList'
import {
  OrderErrorState,
  OrderLoadingState,
  OrderMissingState,
} from '@/pages/booking-progress/OrderLoadState'
import BookingBackground from '@/shared/BookingBackground'

const defaultReasons: Record<string, string> = {
  FLIGHT: 'Не удалось забронировать билет',
  HOTEL: 'Отель не подтвердил бронирование',
  INSURANCE: 'Страховка не подтвердилась',
  TRANSFER: 'Трансфер не подтвердился',
}

const failedLabels: Record<string, string> = {
  FLIGHT: 'Не подтверждён',
  HOTEL: 'Не подтверждён',
  INSURANCE: 'Не подтверждена',
  TRANSFER: 'Не подтверждён',
}

const pendingLabels: Record<string, string> = {
  FLIGHT: 'Не оформлен',
  HOTEL: 'Не оформлен',
  INSURANCE: 'Не оформлена',
  TRANSFER: 'Не оформлен',
}

function getCancelledStepBadge(step: BookingStepDto): { label: string; className: string } {
  if (step.status === 'FAILED') {
    return {
      label: failedLabels[step.type] ?? 'Не подтверждена',
      className: 'bg-[#fff0ef] text-[#bd291f]',
    }
  }
  if (step.status === 'CANCELLED') {
    return { label: 'Отменён', className: 'bg-[#fff0ef] text-[#bd291f]' }
  }
  if (step.status === 'CANCELLING') {
    return { label: 'Отменяем', className: 'bg-[#fff0ef] text-[#bd291f]' }
  }
  return {
    label: pendingLabels[step.type] ?? 'Не оформлена',
    className: 'bg-[#f0f1f3] text-text-primary',
  }
}

function BookingCancelledPage() {
  const orderId = resolveActiveOrderId() ?? ''
  const stored = readStoredBookingById(orderId)

  const orderQuery = useOrderQuery(orderId, Boolean(orderId))
  const historyQuery = useOrderHistoryQuery(orderId, Boolean(orderId))
  const order = orderQuery.isError ? undefined : orderQuery.data

  useEffect(() => {
    if (order) updateStoredOrderSnapshot(order)
  }, [order])

  if (!orderId) return <OrderMissingState title="Отменённый заказ не найден" />
  if (orderQuery.isLoading && !order) return <OrderLoadingState orderId={orderId} />
  if (orderQuery.isError) {
    return <OrderErrorState error={orderQuery.error} onRetry={() => void orderQuery.refetch()} />
  }
  if (!order) return null

  if (order.status !== 'CANCELLED' && order.status !== 'COMPLETED') {
    return (
      <section className="py-10">
        <h1 className="text-2xl font-semibold">Бронирование ещё не завершено</h1>
        <Link
          to="/booking"
          search={{ orderId: order.id }}
          className="mt-4 inline-flex rounded-xl bg-accent px-5 py-3 font-semibold"
        >
          Посмотреть статус
        </Link>
      </section>
    )
  }

  if (order.status !== 'CANCELLED') {
    return (
      <section className="py-10">
        <h1 className="text-2xl font-semibold">Отменённый заказ не найден</h1>
        <Link
          to="/booking/success"
          search={{ orderId: order.id }}
          className="mt-4 inline-flex rounded-xl bg-accent px-5 py-3 font-semibold"
        >
          Открыть заказ
        </Link>
      </section>
    )
  }

  const steps = order.bookingSteps ?? []
  const flightCount = steps.filter((s) => s.type === 'FLIGHT').length
  const retry = getReselection(steps)
  const failedStep = steps.find((step) => step.status === 'FAILED')
  const reason =
    order.userMessage ||
    failedStep?.userMessage ||
    (failedStep ? defaultReasons[failedStep.type] : null) ||
    'Заказ отменён'
  const history = historyQuery.data?.length ? historyQuery.data : order.operationHistory

  return (
    <section className="relative isolate min-h-[calc(100vh-80px)] pt-6 pb-[200px] sm:pt-10 md:pb-[240px]">
      <BookingBackground />
      <header className="flex items-start gap-4 border-b border-[#e1e4e8] pb-6 sm:items-center">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fff0ef] text-2xl font-semibold text-[#c32d21]"
        >
          !
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold sm:text-3xl">Заказ отменён</h1>
          <p className="mt-1 text-sm text-text-secondary">{reason}</p>
        </div>
        <p className="hidden text-sm font-semibold sm:block">Заказ отменён</p>
      </header>
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#e1e4e8] md:grid md:grid-cols-2 md:gap-3 md:overflow-visible md:rounded-none md:border-0">
        {steps.map((step) => {
          const badge = getCancelledStepBadge(step)
          return (
            <BookingStepCard
              key={step.id}
              step={step}
              trip={stored?.trip}
              hasMultipleFlights={flightCount > 1}
              badgeText={badge.label}
              badgeClassName={badge.className}
            >
              {retry?.id === step.id && (
                <Link
                  to={retry.to}
                  state={{ replaceReturn: retry.replaceReturn }}
                  onClick={retry.prepare}
                  className="inline-flex min-h-10 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-text-primary hover:brightness-95"
                >
                  {retry.label}
                </Link>
              )}
            </BookingStepCard>
          )
        })}
      </div>
      <OrderHistoryList
        history={history}
        onRetry={historyQuery.isError ? () => void historyQuery.refetch() : undefined}
      />
      <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Link
          to="/"
          className="flex min-h-11 items-center justify-center rounded-xl bg-[#e7e9ec] px-3 text-center text-sm font-semibold sm:px-6"
        >
          На главную
        </Link>
        <Link
          to="/"
          className="flex min-h-11 items-center justify-center rounded-xl bg-accent px-3 text-center text-sm font-semibold sm:px-6"
        >
          Собрать заново
        </Link>
      </div>
    </section>
  )
}
export default BookingCancelledPage
