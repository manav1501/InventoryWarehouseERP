import '@testing-library/jest-dom/vitest'

class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(globalThis, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: IO,
})
Object.defineProperty(globalThis, 'ResizeObserver', {
  writable: true,
  configurable: true,
  value: RO,
})
