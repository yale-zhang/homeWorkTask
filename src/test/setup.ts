import '@testing-library/jest-dom'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// 清理每个测试后的 DOM
afterEach(() => {
  cleanup()
})
