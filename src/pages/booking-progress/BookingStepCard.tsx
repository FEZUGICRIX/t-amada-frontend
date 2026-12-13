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
}: {
  step: BookingStepDto
  trip?: BookingTrip
  hasMultipleFlights: boolean
  badgeText: string
  badgeClassName: string
  showPriceTransition?: boolean
}) {
  const name = getStepDisplayName(step.type, step.flightDirection, hasMultipleFlights)
  const displayPrice =
    showPriceTransition && step.proposedPrice != null ? step.proposedPrice : step.price

  return (
    <div className="flex min-h-16 items-start justify-between gap-3 border-b border-[#e1e4e8] bg-white px-4 py-4 last:border-b-0 md:rounded-2xl md:border md:p-5">
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">{name}</h2>
        <BookingTripDetails
          trip={trip}
          service={{ id: step.type.toLowerCase(), name, price: step.price }}
          step={step}
        />
        <p className="mt-1 hidden text-sm text-text-secondary md:block">
          {showPriceTransition && step.previousPrice != null && step.proposedPrice != null ? (
            <>
              <span className="line-through">{formatPrice(step.previousPrice)}</span>{' '}
              <strong className="text-text-primary">{formatPrice(step.proposedPrice)}</strong>
            </>
          ) : (
            formatPrice(displayPrice)
          )}
        </p>
        {step.userMessage && step.status === 'FAILED' && (
          <p className="mt-1 text-xs text-[#bd291f]">{step.userMessage}</p>
        )}
      </div>
      <span className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${badgeClassName}`}>
        {badgeText}
      </span>
    </div>
  )
}
