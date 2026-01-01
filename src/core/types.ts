export type Action = string;

/**
 * Represents a stateless request to perform an action.
 * Does not contain user IDs or account balances.
 */
export interface Intent<TContext = Record<string, any>> {
  /** unique identifier for this specific intent instance (for idempotency/logging) */
  id: string;
  /** The abstract action being requested (e.g., 'SPEND', 'ACCESS', 'MINT') */
  action: Action;
  /** Optional quantitative value (e.g., amount of currency, compute units) */
  amount?: number;
  /** The resource being acted upon (e.g., 'pool_id', 'file_path') */
  resource?: string;
  /** Arbitrary context data required for policy evaluation */
  context: TContext;
  /** Unix timestamp of when the intent was created */
  timestamp: number;
}

/**
 * The outcome of an authorization request.
 */
export interface AuthorizationResult {
  allowed: boolean;
  /** If denied, contains the specific reasons why */
  reasons: string[];
  /** Optional metadata returned by the evaluation */
  meta?: Record<string, any>;
}

/**
 * A Rule is a synchronous function that evaluates an Intent.
 * It returns true if the intent satisfies the rule, or a string reason if it fails.
 */
export type Rule<TContext = any> = (intent: Intent<TContext>) => boolean | string;
