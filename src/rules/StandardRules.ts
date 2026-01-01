import { Rule, Intent } from "../core/types";

export const StandardRules = {
  /**
   * Enforces that the intent amount does not exceed a limit.
   */
  maxAmount: (limit: number): Rule => {
    return (intent: Intent) => {
      if (intent.amount === undefined) return "Amount is required";
      return intent.amount <= limit || `Amount ${intent.amount} exceeds limit of ${limit}`;
    };
  },

  /**
   * Enforces that the intent.action matches a specific string.
   */
  allowAction: (allowedAction: string): Rule => {
    return (intent: Intent) => {
      return intent.action === allowedAction || `Action '${intent.action}' is not allowed (expected '${allowedAction}')`;
    };
  },

  /**
   * Enforces that the intent is executed before a certain timestamp.
   */
  expiresAt: (expiryTimestamp: number): Rule => {
    return (intent: Intent) => {
      return intent.timestamp <= expiryTimestamp || `Intent expired at ${expiryTimestamp}`;
    };
  },
  
  /**
   * Validates that a specific field in the context context matches a value.
   */
  requireContext: (key: string, value: any): Rule => {
    return (intent: Intent) => {
       const ctxValue = intent.context ? intent.context[key] : undefined;
       return ctxValue === value || `Context mismatch: ${key} expected '${value}', got '${ctxValue}'`;
    };
  },

  /**
   * Validates that the resource matches.
   */
  allowResource: (resourcePattern: string | RegExp): Rule => {
    return (intent: Intent) => {
      if (!intent.resource) return "Resource is required";
      if (resourcePattern instanceof RegExp) {
        return resourcePattern.test(intent.resource) || `Resource '${intent.resource}' does not match pattern`;
      }
      return intent.resource === resourcePattern || `Resource '${intent.resource}' is not allowed`;
    };
  },

  /**
   * Checks if a specific value (from context or intent field) is in a strict allowlist.
   * Usage: StandardRules.inList('context.role', ['admin', 'manager'])
   */
  inList: (path: string, allowedValues: any[]): Rule => {
    return (intent: Intent) => {
      // Helper to access nested properties (e.g. 'context.role')
      const value = path.split('.').reduce((obj: any, key) => obj?.[key], intent);
      return allowedValues.includes(value) || `Value '${value}' at '${path}' is not in allowlist: [${allowedValues.join(', ')}]`;
    };
  },

  /**
   * Enforces a numeric range (inclusive).
   */
  numericRange: (path: string, min: number, max: number): Rule => {
    return (intent: Intent) => {
      const value = path.split('.').reduce((obj: any, key) => obj?.[key], intent);
      if (typeof value !== 'number') return `Field '${path}' must be a number`;
      return (value >= min && value <= max) || `Value ${value} at '${path}' is out of range [${min}, ${max}]`;
    };
  }
};
