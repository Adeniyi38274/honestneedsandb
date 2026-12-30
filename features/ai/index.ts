/**
 * AI feature module (AI-01..AI-12).
 * Barrel export of all AI components, shared primitives, hooks, and types.
 */



// Admin
export { ModerationQueue } from './components/ModerationQueue'
export { FraudQueue } from './components/FraudQueue'


// Shared primitives
export * from './components/shared'

// Hooks & types re-exports for convenience
export * from '@/api/hooks/useAI'
export type * from '@/types/ai'

