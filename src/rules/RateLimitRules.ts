import { Rule, Intent } from "../core/types";

/**
 * Rate limiting rules for authorization policies.
 * These rules require external state tracking (via context) to function properly.
 * 
 * For stateless evaluation, the context should include:
 * - rateLimitState: An object tracking counts per time window
 * 
 * Example context:
 * {
 *   rateLimitState: {
 *     "perDay": { count: 5, windowStart: 1234567890 },
 *     "perHour": { count: 2, windowStart: 1234567890 }
 *   }
 * }
 */
export const RateLimitRules = {
  /**
   * Enforces a maximum number of intents per day.
   * Requires context.rateLimitState.perDay to be provided.
   */
  maxPerDay: (maxCount: number): Rule => {
    return (intent: Intent) => {
      const state = intent.context?.rateLimitState?.perDay as { count: number; windowStart: number } | undefined;
      if (!state) {
        // If state is not provided, we can't enforce. In production, you might want to fail or warn.
        return true; // Or return "Rate limit state not provided";
      }
      
      const now = Date.now();
      const dayStart = new Date(now).setUTCHours(0, 0, 0, 0);
      
      // Reset if we're in a new day
      if (state.windowStart < dayStart) {
        state.count = 0;
        state.windowStart = dayStart;
      }
      
      if (state.count >= maxCount) {
        return `Daily rate limit exceeded: ${state.count}/${maxCount} intents used`;
      }
      
      // Increment count (this would be done by the caller after authorization)
      return true;
    };
  },

  /**
   * Enforces a maximum number of intents per hour.
   */
  maxPerHour: (maxCount: number): Rule => {
    return (intent: Intent) => {
      const state = intent.context?.rateLimitState?.perHour as { count: number; windowStart: number } | undefined;
      if (!state) {
        return true;
      }
      
      const now = Date.now();
      const hourStart = new Date(now).setUTCMinutes(0, 0, 0, 0);
      
      if (state.windowStart < hourStart) {
        state.count = 0;
        state.windowStart = hourStart;
      }
      
      if (state.count >= maxCount) {
        return `Hourly rate limit exceeded: ${state.count}/${maxCount} intents used`;
      }
      
      return true;
    };
  },

  /**
   * Enforces a maximum number of intents per minute.
   */
  maxPerMinute: (maxCount: number): Rule => {
    return (intent: Intent) => {
      const state = intent.context?.rateLimitState?.perMinute as { count: number; windowStart: number } | undefined;
      if (!state) {
        return true;
      }
      
      const now = Date.now();
      const minuteStart = new Date(now).setUTCSeconds(0, 0);
      
      if (state.windowStart < minuteStart) {
        state.count = 0;
        state.windowStart = minuteStart;
      }
      
      if (state.count >= maxCount) {
        return `Per-minute rate limit exceeded: ${state.count}/${maxCount} intents used`;
      }
      
      return true;
    };
  },

  /**
   * Enforces a maximum spending amount per day.
   * Requires context.rateLimitState.dailySpent to be provided.
   */
  maxSpendingPerDay: (maxAmount: number): Rule => {
    return (intent: Intent) => {
      const state = intent.context?.rateLimitState?.dailySpent as { amount: number; windowStart: number } | undefined;
      if (!state) {
        return true;
      }
      
      const now = Date.now();
      const dayStart = new Date(now).setUTCHours(0, 0, 0, 0);
      
      if (state.windowStart < dayStart) {
        state.amount = 0;
        state.windowStart = dayStart;
      }
      
      const newTotal = (state.amount || 0) + (intent.amount || 0);
      if (newTotal > maxAmount) {
        return `Daily spending limit exceeded: ${newTotal} exceeds ${maxAmount}`;
      }
      
      return true;
    };
  },

  /**
   * Enforces a maximum spending amount per transaction.
   */
  maxPerTransaction: (maxAmount: number): Rule => {
    return (intent: Intent) => {
      if (intent.amount === undefined) {
        return "Amount is required for transaction limit check";
      }
      return intent.amount <= maxAmount 
        ? true 
        : `Transaction amount ${intent.amount} exceeds per-transaction limit ${maxAmount}`;
    };
  },
};

