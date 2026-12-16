import type { RoleKey } from '@/types'
import { ROLE_LABEL } from '@/config/permissions'

export const DEMO_PASSWORD = 'Demo@123'
export const DEMO_OTP = '123456'

export interface DemoAccount {
  email: string
  name: string
  roleKey: RoleKey
  title: string
  phone: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: 'admin@stockflow.demo', name: 'Aanya Shah', roleKey: 'admin', title: 'Super Admin', phone: '9820091101' },
  { email: 'warehouse@stockflow.demo', name: 'Rahul Deshmukh', roleKey: 'warehouse_manager', title: 'Warehouse Manager', phone: '9845012202' },
  { email: 'inventory@stockflow.demo', name: 'Meera Iyer', roleKey: 'inventory_manager', title: 'Inventory Manager', phone: '9900113344' },
  { email: 'procurement@stockflow.demo', name: 'Vikram Khanna', roleKey: 'procurement_manager', title: 'Procurement Manager', phone: '9811122233' },
  { email: 'sales@stockflow.demo', name: 'Neha Kulkarni', roleKey: 'sales_manager', title: 'Sales Manager', phone: '9765432108' },
  { email: 'finance@stockflow.demo', name: 'Arjun Mehta', roleKey: 'finance_manager', title: 'Finance Manager', phone: '9930044556' },
  { email: 'operations@stockflow.demo', name: 'Farhan Qureshi', roleKey: 'operations_manager', title: 'Operations Manager', phone: '9886077881' },
  { email: 'auditor@stockflow.demo', name: 'Leela Nair', roleKey: 'auditor', title: 'Internal Auditor', phone: '9741223344' },
  { email: 'staff@stockflow.demo', name: 'Suresh Pawar', roleKey: 'warehouse_staff', title: 'Warehouse Associate', phone: '9702556677' },
]

export function findDemoAccount(email: string) {
  return DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase())
}

export function roleLabel(role: RoleKey) {
  return ROLE_LABEL[role]
}
