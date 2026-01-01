import { Intent, AuthorizationResult } from "../core/types";
import { Policy } from "../core/Policy";

export class AuthorizationEngine {
  /**
   * Pure function to evaluate an Intent against a Policy.
   * strictly deterministic: same intent + same policy = same result.
   */
  static authorize<T>(
    intent: Intent<T>,
    policy: Policy<T>
  ): AuthorizationResult {
    const rules = policy.getRules();
    const reasons: string[] = [];

    for (const rule of rules) {
      try {
        const result = rule(intent);
        if (result !== true) {
          // If the rule returned a string, it's a specific rejection reason
          // If it returned false, use a generic reason
          reasons.push(
            typeof result === "string"
              ? result
              : `Rule failed for policy '${policy.name}'`
          );
        }
      } catch (error: any) {
        reasons.push(`Runtime error in rule execution: ${error.message}`);
      }
    }

    return {
      allowed: reasons.length === 0,
      reasons,
    };
  }

  /**
   * Batch authorize an intent against multiple policies.
   * Returns true if ANY policy allows it (union of permissions).
   *
   * @param intent The intent to authorize
   * @param policies Array of policies to check
   * @returns AuthorizationResult with allowed=true if at least one policy allows
   */
  static authorizeAny<T>(
    intent: Intent<T>,
    policies: Policy<T>[]
  ): AuthorizationResult {
    const allReasons: string[] = [];

    for (const policy of policies) {
      const result = this.authorize(intent, policy);
      if (result.allowed) {
        return {
          allowed: true,
          reasons: [],
          meta: { matchedPolicy: policy.name },
        };
      }
      allReasons.push(...result.reasons.map((r) => `[${policy.name}] ${r}`));
    }

    return {
      allowed: false,
      reasons: allReasons,
    };
  }

  /**
   * Batch authorize an intent against multiple policies.
   * Returns true only if ALL policies allow it (intersection of permissions).
   *
   * @param intent The intent to authorize
   * @param policies Array of policies to check
   * @returns AuthorizationResult with allowed=true only if all policies allow
   */
  static authorizeAll<T>(
    intent: Intent<T>,
    policies: Policy<T>[]
  ): AuthorizationResult {
    const allReasons: string[] = [];

    for (const policy of policies) {
      const result = this.authorize(intent, policy);
      if (!result.allowed) {
        allReasons.push(...result.reasons.map((r) => `[${policy.name}] ${r}`));
      }
    }

    return {
      allowed: allReasons.length === 0,
      reasons: allReasons,
    };
  }

  /**
   * Batch authorize multiple intents against a single policy.
   *
   * @param intents Array of intents to authorize
   * @param policy The policy to check against
   * @returns Array of authorization results, one per intent
   */
  static authorizeBatch<T>(
    intents: Intent<T>[],
    policy: Policy<T>
  ): AuthorizationResult[] {
    return intents.map((intent) => this.authorize(intent, policy));
  }

  /**
   * Batch authorize multiple intents against multiple policies.
   * Each intent is checked against all policies using authorizeAny logic.
   *
   * @param intents Array of intents to authorize
   * @param policies Array of policies to check
   * @returns Array of authorization results, one per intent
   */
  static authorizeBatchAny<T>(
    intents: Intent<T>[],
    policies: Policy<T>[]
  ): AuthorizationResult[] {
    return intents.map((intent) => this.authorizeAny(intent, policies));
  }
}
