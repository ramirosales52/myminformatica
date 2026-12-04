import { describe, expect, it } from 'vitest'
import { customerPhoneStatistics, phoneOrigin } from '../src/lib/phoneStatistics'

const customer = (phone: string, deleted_at: string | null = null) => ({ phone, deleted_at })

describe('Origen telefónico de clientes', () => {
  it.each([
    ['+52 55 1234 5678', 'MX'],
    ['+5215512345678', 'MX'],
    ['+52 1 (55) 1234-5678', 'MX'],
    ['0052 1 55 1234 5678', 'MX'],
    ['+56 9 6123 4567', 'CL'],
    ['+1 (929) 234-5678', 'US'],
    ['+1 416 234 5678', 'CA'],
    ['+1 809 234 5678', 'DO'],
    ['+1 787 234 5678', 'PR'],
    ['0052 55 1234 5678', 'MX'],
  ])('identifica %s sin confundir los países que comparten +1', (phone, country) => {
    expect(phoneOrigin(phone)?.country).toBe(country)
  })

  it.each([
    '',
    '3515123456',
    '+99912345678',
    '+56',
    '+52 1 55 1234',
    '+52 1 55 1234 56789',
    '+52 1 11 1234 5678',
    '+1 800 234 5678',
    '+870773111632',
    'Llamá al +52 55 1234 5678',
  ])('no inventa el origen de %s', (phone) => expect(phoneOrigin(phone)).toBeNull())

  it('cuenta fichas activas, no turnos, y mantiene denominadores y exclusiones', () => {
    const stats = customerPhoneStatistics([
      customer('+19292345678'),
      customer('+12122345678'),
      customer('+13052345678'),
      customer('+525512345678'),
      customer('+525512345678'),
      customer('+14162345678'),
      customer(' '),
      customer('3515123456'),
      customer('+525512345678', '2026-12-03'),
    ])
    expect(stats).toMatchObject({
      total: 8,
      identified: 6,
      withoutPhone: 1,
      unidentified: 1,
    })
    expect(stats.countries[0]).toMatchObject({ name: 'Estados Unidos', count: 3, percent: 50 })
    expect(stats.countries.reduce((n, row) => n + row.count, 0)).toBe(stats.identified)
  })

  it('agrupa los formatos actuales y antiguos de México sin tocar los teléfonos', () => {
    const customers = [customer('+525512345678'), customer('+52 1 (55) 1234-5678')]
    expect(customerPhoneStatistics(customers)).toMatchObject({
      identified: 2,
      unidentified: 0,
      countries: [{ name: 'México', count: 2, codes: ['+52'], percent: 100 }],
    })
    expect(customers[1].phone).toBe('+52 1 (55) 1234-5678')
  })

  it('recalcula altas, modificaciones y bajas sin persistir contadores', () => {
    const customers = [customer('+525512345678')]
    expect(customerPhoneStatistics(customers).countries[0].name).toBe('México')
    customers[0].phone = '+19292345678'
    expect(customerPhoneStatistics(customers).countries[0].name).toBe('Estados Unidos')
    customers[0].deleted_at = '2026-12-03'
    expect(customerPhoneStatistics(customers).total).toBe(0)
  })

  it('maneja un listado vacío y ordena los empates por nombre', () => {
    expect(customerPhoneStatistics([])).toMatchObject({ total: 0, countries: [] })
    const stats = customerPhoneStatistics([customer('+525512345678'), customer('+56961234567')])
    expect(stats.countries.map((row) => row.name)).toEqual(['Chile', 'México'])
  })
})
