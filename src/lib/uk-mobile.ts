import {parsePhoneNumberFromString} from 'libphonenumber-js/max'

export function ukMobile(value: string | null) {
  if (!value || value.length > 30) return null
  const digits = value.trim().replace(/[ ()-]/g, '')
  if (!/^(?:0|(?:\+|00)?44(?:0)?)7\d{9}$/.test(digits)) return null
  const phone = parsePhoneNumberFromString(digits, {defaultCountry:'GB', extract:false})
  return phone?.country === 'GB' && phone.getType() === 'MOBILE' ? phone.number : null
}
