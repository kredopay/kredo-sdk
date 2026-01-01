import { Policy } from "./Policy";

/**
 * A registry for managing and retrieving policies by name.
 * Useful for applications that need to manage multiple policies.
 */
export class PolicyRegistry {
  private policies: Map<string, Policy> = new Map();

  /**
   * Registers a policy in the registry.
   */
  register(policy: Policy): void {
    if (this.policies.has(policy.name)) {
      throw new Error(`Policy '${policy.name}' already exists in registry`);
    }
    this.policies.set(policy.name, policy);
  }

  /**
   * Gets a policy by name.
   */
  get(name: string): Policy | undefined {
    return this.policies.get(name);
  }

  /**
   * Gets a policy by name, throwing if not found.
   */
  getOrThrow(name: string): Policy {
    const policy = this.policies.get(name);
    if (!policy) {
      throw new Error(`Policy '${name}' not found in registry`);
    }
    return policy;
  }

  /**
   * Checks if a policy exists in the registry.
   */
  has(name: string): boolean {
    return this.policies.has(name);
  }

  /**
   * Removes a policy from the registry.
   */
  remove(name: string): boolean {
    return this.policies.delete(name);
  }

  /**
   * Lists all policy names in the registry.
   */
  listNames(): string[] {
    return Array.from(this.policies.keys());
  }

  /**
   * Lists all policies in the registry.
   */
  listPolicies(): Policy[] {
    return Array.from(this.policies.values());
  }

  /**
   * Clears all policies from the registry.
   */
  clear(): void {
    this.policies.clear();
  }

  /**
   * Gets the number of policies in the registry.
   */
  size(): number {
    return this.policies.size;
  }

  /**
   * Creates a new PolicyRegistry instance.
   */
  static create(): PolicyRegistry {
    return new PolicyRegistry();
  }
}

