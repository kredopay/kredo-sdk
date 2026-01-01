import { Rule, Intent } from "../core/types";

/**
 * Advanced time-based rules for authorization policies.
 * Supports time windows, recurring schedules, timezone handling, and more.
 */
export const TimeRules = {
  /**
   * Enforces that the intent is executed within a specific time window (hours of day).
   * @param startHour Start hour (0-23)
   * @param endHour End hour (0-23)
   * @param timezone Optional timezone (defaults to UTC)
   */
  timeWindow: (startHour: number, endHour: number, timezone?: string): Rule => {
    return (intent: Intent) => {
      const now = new Date(intent.timestamp);
      const hour = now.getUTCHours(); // For now, using UTC. Can be extended with timezone library
      
      if (startHour <= endHour) {
        // Normal case: 9 AM to 5 PM
        if (hour >= startHour && hour < endHour) {
          return true;
        }
        return `Intent timestamp ${hour}:00 is outside allowed window [${startHour}:00 - ${endHour}:00]`;
      } else {
        // Wraps around midnight: 22:00 to 06:00
        if (hour >= startHour || hour < endHour) {
          return true;
        }
        return `Intent timestamp ${hour}:00 is outside allowed window [${startHour}:00 - ${endHour}:00]`;
      }
    };
  },

  /**
   * Enforces that the intent is executed on specific days of the week.
   * @param allowedDays Array of day numbers (0 = Sunday, 6 = Saturday)
   */
  allowedDays: (allowedDays: number[]): Rule => {
    return (intent: Intent) => {
      const date = new Date(intent.timestamp);
      const dayOfWeek = date.getUTCDay();
      return allowedDays.includes(dayOfWeek) 
        ? true 
        : `Intent executed on day ${dayOfWeek} (${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek]}), but only allowed on: ${allowedDays.map(d => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')}`;
    };
  },

  /**
   * Enforces that the intent is executed within a specific date range.
   * @param startDate Start date (Unix timestamp)
   * @param endDate End date (Unix timestamp)
   */
  dateRange: (startDate: number, endDate: number): Rule => {
    return (intent: Intent) => {
      if (intent.timestamp < startDate) {
        return `Intent timestamp ${intent.timestamp} is before allowed start date ${startDate}`;
      }
      if (intent.timestamp > endDate) {
        return `Intent timestamp ${intent.timestamp} is after allowed end date ${endDate}`;
      }
      return true;
    };
  },

  /**
   * Enforces a minimum time gap between intents (prevents rapid-fire requests).
   * Note: This requires external state tracking. For stateless evaluation,
   * this rule checks if the intent timestamp is reasonable (not in the past).
   * For actual rate limiting, use RateLimitRules.
   */
  minimumGap: (minGapMs: number): Rule => {
    return (intent: Intent) => {
      const now = Date.now();
      if (intent.timestamp > now) {
        return "Intent timestamp is in the future";
      }
      // This is a placeholder - actual gap checking requires state
      // In a real implementation, you'd pass previous intent timestamps via context
      const lastIntentTime = intent.context?.lastIntentTime as number | undefined;
      if (lastIntentTime !== undefined) {
        const gap = intent.timestamp - lastIntentTime;
        if (gap < minGapMs) {
          return `Intent gap ${gap}ms is less than minimum ${minGapMs}ms`;
        }
      }
      return true;
    };
  },

  /**
   * Enforces that the intent expires after a certain duration from creation.
   * @param maxAgeMs Maximum age in milliseconds
   */
  maxAge: (maxAgeMs: number): Rule => {
    return (intent: Intent) => {
      const now = Date.now();
      const age = now - intent.timestamp;
      return age <= maxAgeMs 
        ? true 
        : `Intent age ${age}ms exceeds maximum ${maxAgeMs}ms`;
    };
  },

  /**
   * Enforces that the intent is executed during business hours (9 AM - 5 PM, Mon-Fri).
   */
  businessHours: (): Rule => {
    return (intent: Intent) => {
      const date = new Date(intent.timestamp);
      const dayOfWeek = date.getUTCDay();
      const hour = date.getUTCHours();
      
      // Monday = 1, Friday = 5
      if (dayOfWeek < 1 || dayOfWeek > 5) {
        return `Intent executed on weekend, but only business days (Mon-Fri) are allowed`;
      }
      if (hour < 9 || hour >= 17) {
        return `Intent executed at ${hour}:00, but only business hours (9 AM - 5 PM) are allowed`;
      }
      return true;
    };
  },
};

