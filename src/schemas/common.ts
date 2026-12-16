import { z } from 'zod'

export const emailSchema = z.string().email('Enter a valid email.')
export const nonEmpty = z.string().trim().min(1, 'Required.')
export const positiveQty = z.coerce.number().positive('Quantity must be positive.')
export const inrMoney = z.coerce.number().nonnegative('Amount cannot be negative.')
