import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
const mod = await server.ssrLoadModule('/src/seed/buildSeed.ts')
const data = mod.buildSeed()
console.log(JSON.stringify({
  products: data.products.length,
  salesOrders: data.salesOrders.length,
  shipments: data.shipments.length,
  transfers: data.transfers.length,
  grn: data.goodsReceipts.length,
  ledger: data.ledger.length,
  balances: data.balances.length,
  batches: data.batches.length,
  serials: data.serials.length,
  invoices: data.invoices.length,
}, null, 2))
await server.close()
