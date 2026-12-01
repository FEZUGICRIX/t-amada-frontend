import { describe, expect, it } from 'vitest'
import { mapHotel, makeHotelSearchParams } from './hotelApiAdapter'
import type { HotelDto } from '@/entities/hotel'

describe('hotel API', () => {
  it('uses the backend description, prices and identifier without inventing cancellation', () => {
    const dto: HotelDto = {
      id: 'real-id',
      name: 'Отель',
      city: 'Сочи',
      stars: 4,
      address: null,
      description: null,
      imageUrl: null,
      locationTag: null,
      tags: [],
      hasBreakfast: false,
      availableRooms: 2,
      pricePerNight: '8500.00',
      totalPrice: '17000.00',
    }
    const hotel = mapHotel(dto)
    expect(hotel.id).toBe('real-id')
    expect(hotel.price).toBe(8500)
    expect(hotel.totalPrice).toBe(17000)
    expect(hotel.freeCancellation).toBeUndefined()
  })
  it('does not send infants in guest capacity while backend still counts them', () => {
    expect(
      makeHotelSearchParams(
        'Сочи',
        { start: '2026-12-03', end: '2026-12-05' },
        { adults: 2, children: 1, infants: 1 },
      ),
    ).toEqual({
      city: 'Сочи',
      checkIn: '2026-12-03',
      checkOut: '2026-12-05',
      adultsCount: 2,
      childrenCount: 1,
    })
  })
})
