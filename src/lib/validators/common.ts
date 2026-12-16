import { z } from 'zod'

export const idSchema = z.string().min(1)
export const emailSchema = z.string().trim().email().transform((v) => v.toLowerCase())
export const phoneInSchema = z
  .string()
  .trim()
  .regex(/^(\+91[\-\s]?)?[6-9]\d{9}$/, 'Enter a valid Indian mobile number.')
export const gstinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid GSTIN.')
export const pinSchema = z.string().regex(/^\d{6}$/, 'PIN must be 6 digits.')
export const skuSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9\-_./]{1,31}$/, 'SKU format is invalid.')
export const hsnSchema = z.string().regex(/^\d{4,8}$/, 'HSN should be 4–8 digits.')
export const moneyInrSchema = z.number().finite().nonnegative()
export const qtySchema = z.number().finite().positive()
export const qtyNonNegSchema = z.number().finite().nonnegative()
export const percentSchema = z.number().min(0).max(100)
export const otpSchema = z.string().regex(/^\d{6}$/, 'Enter a 6-digit code.')
export const isoDateSchema = z.string().datetime({ offset: true }).or(z.string().min(10))
