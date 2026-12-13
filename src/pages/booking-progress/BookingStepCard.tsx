import type { ReactNode } from 'react'
import type { BookingStepDto } from '@/entities/order'
import formatPrice from '@/pages/flight-selection/formatPrice'
import { getStepDisplayName, type BookingTrip } from './bookingData'
import BookingTripDetails from './BookingTripDetails'

export function BookingStepCard({
  step,
  trip,
  hasMultipleFlights,
  badgeText,
  badgeClassName,
  showPriceTransition = false,
  children,
}: {
  step: BookingStepDto
  trip?: BookingTrip
  hasMultipleFlights: boolean
  badgeText: string
  badgeClassName: string
  showPriceTransition?: boolean
  children?: ReactNode
}) {
  const name = getStepDisplayName(step.type, step.flightDirection, hasMultipleFlights)
  const proposedPrice = showPriceTransition ? step.proposedPrice : null
  const cancelled = step.status === 'CANCELLED' && (step.type === 'FLIGHT' || step.type === 'HOTEL')

  return (
    <article
      aria-label={name}
      className="flex min-h-16 flex-col justify-between gap-1 border-b border-[#e1e4e8] bg-white px-4 py-4 last:border-b-0 md:rounded-2xl md:border md:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{name}</h2>
          <BookingTripDetails
            trip={trip}
            service={{ id: step.type.toLowerCase(), name, price: step.price }}
            step={step}
          />
          {step.userMessage && step.status === 'FAILED' && (
            <p className="mt-1 text-xs text-[#bd291f]">{step.userMessage}</p>
          )}
        </div>
        <span className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${badgeClassName}`}>
          {badgeText}
        </span>
      </div>
      {cancelled && (
        <p className="text-sm text-[#bd291f]">
          {step.type === 'FLIGHT' ? 'Бронирование билета отменено' : 'Бронирование отеля отменено'}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {proposedPrice != null ? (
          <p aria-live="polite" className="flex flex-wrap items-baseline gap-2">
            <del className="whitespace-nowrap text-sm text-text-secondary">
              <span className="sr-only">Старая цена </span>
              {formatPrice(step.previousPrice ?? step.price)}
            </del>
            <strong className="whitespace-nowrap text-lg text-text-primary">
              <span className="sr-only">Новая цена </span>
              {formatPrice(proposedPrice)}
            </strong>
          </p>
        ) : (
          <p className="hidden text-sm text-text-secondary md:block">{formatPrice(step.price)}</p>
        )}
        {children}
      </div>
    </article>
  )
}
