import { parsePhoneNumberFromString } from 'libphonenumber-js/max'
import type { Customer } from './types'

export function phoneOrigin(raw: string) {
  const input = raw.trim().replace(/^00/, '+')
  if (!input.startsWith('+')) return null
  let phone = parsePhoneNumberFromString(input, { extract: false })
  // Older Mexican mobile/WhatsApp numbers retain the retired +52 1 prefix.
  // Accept that exact legacy shape for statistics, without changing stored data.
  if (phone?.country === 'MX' && /^1\d{10}$/.test(phone.nationalNumber)) {
    phone = parsePhoneNumberFromString(`+52${phone.nationalNumber.slice(1)}`, { extract: false })
  }
  if (!phone?.isValid() || !phone.country) return null
  // NANP toll-free/premium/personal numbers do not establish a country.
  if (
    phone.countryCallingCode === '1' &&
    ['TOLL_FREE', 'PREMIUM_RATE', 'PERSONAL_NUMBER', 'SHARED_COST'].includes(phone.getType() ?? '')
  )
    return null
  return {
    country: phone.country,
    callingCode: `+${phone.countryCallingCode}`,
  }
}

export interface OriginRank {
  name: string
  count: number
  codes: string[]
  percent: number
}

const countryNames = new Intl.DisplayNames(['es'], { type: 'region' })

function ranking(groups: Map<string, { count: number; codes: Set<string> }>, total: number) {
  return [...groups]
    .map(([name, { count, codes }]) => ({
      name,
      count,
      codes: [...codes].sort(),
      percent: total ? (count / total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'))
}

export function customerPhoneStatistics(customers: Pick<Customer, 'phone' | 'deleted_at'>[]) {
  const countries = new Map<string, { count: number; codes: Set<string> }>()
  let total = 0,
    withoutPhone = 0,
    unidentified = 0,
    identified = 0
  const add = (groups: typeof countries, name: string, code: string) => {
    const group = groups.get(name) ?? { count: 0, codes: new Set<string>() }
    group.count++
    group.codes.add(code)
    groups.set(name, group)
  }
  for (const customer of customers) {
    if (customer.deleted_at) continue
    total++
    if (!customer.phone.trim()) {
      withoutPhone++
      continue
    }
    const origin = phoneOrigin(customer.phone)
    if (!origin) {
      unidentified++
      continue
    }
    identified++
    add(countries, countryNames.of(origin.country) ?? origin.country, origin.callingCode)
  }
  return {
    total,
    withoutPhone,
    unidentified,
    identified,
    countries: ranking(countries, identified),
  }
}
