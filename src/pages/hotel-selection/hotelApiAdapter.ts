import type { HotelDto, SearchHotelsParams } from '@/entities/hotel'
import type { Hotel } from './hotels'
import type { TripPeriod } from '@/shared/tripPeriodData'

export function mapHotel(dto: HotelDto): Hotel {
  return {
    id: dto.id,
    name: dto.name,
    address: dto.address ?? '',
    stars: dto.stars,
    description: [dto.city, dto.locationTag].filter(Boolean).join(', '),
    details: dto.description ?? '',
    amenities: dto.tags,
    price: Number(dto.pricePerNight),
    totalPrice: dto.totalPrice == null ? undefined : Number(dto.totalPrice),
    image: dto.imageUrl ?? '',
    breakfast: dto.hasBreakfast,
  }
}

export function makeHotelSearchParams(
  city: string,
  period: TripPeriod,
  passengers: { adults: number; children: number; infants: number },
): SearchHotelsParams {
  return {
    city,
    checkIn: period.start ?? undefined,
    checkOut: period.end ?? undefined,
    adultsCount: passengers.adults,
    childrenCount: passengers.children,
  }
}
