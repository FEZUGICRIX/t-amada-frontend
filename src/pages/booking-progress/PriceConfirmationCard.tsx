import type { OrderDto } from '@/entities/order'
import formatPrice from '@/pages/flight-selection/formatPrice'
import { getStepDisplayName } from './bookingData'

function formatDelta(diff: number): string {
  const formatted = formatPrice(Math.abs(diff))
  if (diff > 0) return `+${formatted}`
  if (diff < 0) return `−${formatted}`
  return formatted
}

export function PriceConfirmationCard({
  order,
  isConfirming,
  isRejecting,
  onConfirm,
  onReject,
}: {
  order: OrderDto
  isConfirming: boolean
  isRejecting: boolean
  onConfirm: () => void
  onReject: () => void
}) {
  const steps = order.bookingSteps ?? []
  const flightCount = steps.filter((s) => s.type === 'FLIGHT').length
  const changedSteps = steps.filter((step) => step.status === 'AWAITING_PRICE_CONFIRMATION')
  const disabled = isConfirming || isRejecting

  return (
    <section
      aria-labelledby="price-change-heading"
      className="mt-4 rounded-2xl border border-[#e7c95a] bg-[#fffdf4] p-4 shadow-sm md:p-5"
    >
      <h2 id="price-change-heading" className="text-lg font-semibold text-text-primary">
        Поставщик изменил стоимость услуги
      </h2>
      <p className="mt-1 text-sm text-text-secondary">
        {order.userMessage ||
          'Проверьте обновлённую стоимость поездки и выберите, продолжать ли оформление.'}
      </p>

      {changedSteps.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm">
          {changedSteps.map((step) => {
            const name = getStepDisplayName(step.type, step.flightDirection, flightCount > 1)
            const oldVal = step.previousPrice ?? step.price
            const newVal = step.proposedPrice ?? step.price
            return (
              <li
                key={step.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#efe2ae] bg-white px-3.5 py-2.5"
              >
                <div>
                  <span className="font-semibold">{name}</span>
                  {step.userMessage && (
                    <p className="text-xs text-text-secondary">{step.userMessage}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-right">
                  <span className="text-text-secondary line-through">{formatPrice(oldVal)}</span>
                  <span aria-hidden="true">→</span>
                  <strong className="text-text-primary">{formatPrice(newVal)}</strong>
                  <span className="rounded-md bg-[#fff3cc] px-2 py-0.5 text-xs font-semibold text-[#806000]">
                    {formatDelta(newVal - oldVal)}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-4 grid gap-2 rounded-xl border border-[#efe2ae] bg-white p-3.5 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-text-secondary">Прежняя стоимость (со сбором)</p>
          <p className="mt-0.5 font-semibold text-text-secondary line-through">
            {formatPrice(order.totalPrice)}
          </p>
          <p className="text-xs text-text-secondary">
            Услуги: {formatPrice(order.basePrice)} · сбор {formatPrice(order.serviceFee)}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Новая итоговая стоимость</p>
          <p className="mt-0.5 text-lg font-semibold text-text-primary">
            {formatPrice(order.proposedTotalPrice ?? order.totalPrice)}
          </p>
          {order.proposedBasePrice != null && order.proposedServiceFee != null && (
            <p className="text-xs text-text-secondary">
              Услуги: {formatPrice(order.proposedBasePrice)} · сбор{' '}
              {formatPrice(order.proposedServiceFee)}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={disabled}
          onClick={onConfirm}
          className="min-h-11 cursor-pointer rounded-xl bg-accent px-5 text-sm font-semibold text-text-primary hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isConfirming ? 'Подтверждаем…' : 'Подтвердить и продолжить'}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onReject}
          className="min-h-11 cursor-pointer rounded-xl bg-[#e7e9ec] px-5 text-sm font-semibold text-text-primary hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRejecting ? 'Отменяем…' : 'Отклонить и отменить'}
        </button>
      </div>
    </section>
  )
}
