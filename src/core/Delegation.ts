import { Intent, AuthorizationResult } from "./types";
import { Policy } from "./Policy";
import { AuthorizationEngine } from "../engine/AuthorizationEngine";

/**
 * Represents a delegated permission.
 * In Kredo, permissions can be delegated from one entity to another
 * without transferring ownership of funds.
 */
export interface Delegation {
  /** Unique identifier for this delegation */
  id: string;
  /** The policy that defines what can be done with this delegation */
  policy: Policy;
  /** Timestamp when delegation was created */
  createdAt: number;
  /** Timestamp when delegation expires (optional) */
  expiresAt?: number;
  /** Optional metadata about the delegation */
  metadata?: Record<string, any>;
}

/**
 * Manages delegated permissions.
 * This is a client-side utility for tracking and validating delegations.
 */
export class DelegationManager {
  private delegations: Map<string, Delegation> = new Map();

  /**
   * Registers a new delegation.
   */
  register(delegation: Delegation): void {
    if (this.delegations.has(delegation.id)) {
      throw new Error(`Delegation ${delegation.id} already exists`);
    }
    this.delegations.set(delegation.id, delegation);
  }

  /**
   * Revokes a delegation.
   */
  revoke(delegationId: string): boolean {
    return this.delegations.delete(delegationId);
  }

  /**
   * Checks if a delegation exists and is valid (not expired).
   */
  isValid(delegationId: string): boolean {
    const delegation = this.delegations.get(delegationId);
    if (!delegation) {
      return false;
    }
    if (delegation.expiresAt && Date.now() > delegation.expiresAt) {
      return false;
    }
    return true;
  }

  /**
   * Gets a delegation by ID.
   */
  get(delegationId: string): Delegation | undefined {
    return this.delegations.get(delegationId);
  }

  /**
   * Authorizes an intent using a delegation.
   * The intent must include the delegationId in context.
   */
  authorizeWithDelegation(intent: Intent): AuthorizationResult {
    const delegationId = intent.context?.delegationId as string | undefined;
    if (!delegationId) {
      return {
        allowed: false,
        reasons: ["Delegation ID is required in context"],
      };
    }

    const delegation = this.delegations.get(delegationId);
    if (!delegation) {
      return {
        allowed: false,
        reasons: [`Delegation ${delegationId} not found`],
      };
    }

    if (delegation.expiresAt && Date.now() > delegation.expiresAt) {
      return {
        allowed: false,
        reasons: [`Delegation ${delegationId} has expired`],
      };
    }

    // Authorize the intent using the delegation's policy
    return AuthorizationEngine.authorize(intent, delegation.policy);
  }

  /**
   * Lists all active delegations (not expired).
   */
  listActive(): Delegation[] {
    const now = Date.now();
    return Array.from(this.delegations.values()).filter(
      (d) => !d.expiresAt || d.expiresAt > now
    );
  }

  /**
   * Clears all delegations.
   */
  clear(): void {
    this.delegations.clear();
  }
}

