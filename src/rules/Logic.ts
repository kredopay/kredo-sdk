import { Rule, Intent } from "../core/types";

/**
 * Logic combinators for Rules.
 */
export const Logic = {
  /**
   * Returns true only if ALL provided rules pass.
   * Equivalent to AND.
   */
  allOf: (...rules: Rule[]): Rule => {
    return (intent: Intent) => {
      for (const rule of rules) {
        const result = rule(intent);
        if (result !== true) {
          // Return the specific reason from the failing rule
          return result;
        }
      }
      return true;
    };
  },

  /**
   * Returns true if AT LEAST ONE of the provided rules passes.
   * Equivalent to OR.
   */
  anyOf: (errorMsg: string, ...rules: Rule[]): Rule => {
    return (intent: Intent) => {
      const reasons: string[] = [];
      for (const rule of rules) {
        const result = rule(intent);
        if (result === true) {
          return true;
        }
        reasons.push(typeof result === "string" ? result : "Rule failed");
      }
      // If we got here, none passed.
      return `${errorMsg} (Failures: ${reasons.join(" | ")})`;
    };
  },

  /**
   * Returns true if the rule FAILS.
   * Equivalent to NOT.
   */
  not: (rule: Rule, failureMessage?: string): Rule => {
    return (intent: Intent) => {
      const result = rule(intent);
      if (result === true) {
        return failureMessage || "Rule succeeded but was expected to fail (NOT condition)";
      }
      return true;
    };
  },
};
