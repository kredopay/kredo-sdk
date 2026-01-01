import { Rule, Intent } from "./types";

/**
 * A Policy is a named collection of Rules.
 * All rules in a policy must pass for an Intent to be authorized.
 */
export class Policy<TContext = any> {
  private rules: Rule<TContext>[] = [];

  constructor(public readonly name: string, public readonly description?: string) {}

  /**
   * Adds a rule to the policy.
   * @param rule A function that returns true (pass) or a string (fail reason).
   */
  addRule(rule: Rule<TContext>): Policy<TContext> {
    this.rules.push(rule);
    return this;
  }

  /**
   * Internal method used by the Engine to retrieve rules.
   */
  getRules(): Rule<TContext>[] {
    return this.rules;
  }

  /**
   * Converts the entire policy into a single Rule function.
   * Useful for nesting policies via Logic combinators.
   * Example: Logic.anyOf("Must satisfy A or B", policyA.toRule(), policyB.toRule())
   */
  toRule(): Rule<TContext> {
    return (intent: Intent<TContext>) => {
      for (const rule of this.rules) {
        const result = rule(intent);
        if (result !== true) {
          // If a rule fails, the whole policy fails. 
          // We wrap the reason to indicate which policy failed.
          return `[Policy: ${this.name}] ${typeof result === 'string' ? result : 'Validation failed'}`;
        }
      }
      return true;
    };
  }
}
