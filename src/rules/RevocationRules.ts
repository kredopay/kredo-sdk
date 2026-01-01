import { Rule, Intent } from "../core/types";

/**
 * Revocation rules for authorization policies.
 * Supports blacklists, revocation registries, and permission revocation.
 * 
 * These rules require external state (via context) to check against revocation lists.
 */
export const RevocationRules = {
  /**
   * Enforces that the intent is not from a revoked identity.
   * Requires context.revocationRegistry to be provided.
   * @param identityPath Path to the identity field in context (e.g., 'context.identity.id')
   */
  notRevoked: (identityPath: string = "context.identity.id"): Rule => {
    return (intent: Intent) => {
      const identity = identityPath.split('.').reduce((obj: any, key) => obj?.[key], intent);
      if (!identity) {
        return "Identity is required for revocation check";
      }
      
      const registry = intent.context?.revocationRegistry as Set<string> | string[] | undefined;
      if (!registry) {
        // If no registry provided, assume not revoked
        return true;
      }
      
      const isRevoked = registry instanceof Set 
        ? registry.has(String(identity))
        : registry.includes(String(identity));
      
      return !isRevoked
        ? true
        : `Identity '${identity}' has been revoked`;
    };
  },

  /**
   * Enforces that the intent is not using a revoked permission token.
   * @param tokenPath Path to the permission token field (e.g., 'context.permissionToken')
   */
  notRevokedToken: (tokenPath: string = "context.permissionToken"): Rule => {
    return (intent: Intent) => {
      const token = tokenPath.split('.').reduce((obj: any, key) => obj?.[key], intent);
      if (!token) {
        return "Permission token is required for revocation check";
      }
      
      const revokedTokens = intent.context?.revokedTokens as Set<string> | string[] | undefined;
      if (!revokedTokens) {
        return true;
      }
      
      const isRevoked = revokedTokens instanceof Set
        ? revokedTokens.has(String(token))
        : revokedTokens.includes(String(token));
      
      return !isRevoked
        ? true
        : `Permission token '${token}' has been revoked`;
    };
  },

  /**
   * Enforces that the intent is not from a blacklisted address.
   * @param addressPath Path to the address field (e.g., 'context.address')
   */
  notBlacklisted: (addressPath: string = "context.address"): Rule => {
    return (intent: Intent) => {
      const address = addressPath.split('.').reduce((obj: any, key) => obj?.[key], intent);
      if (!address) {
        return true; // If no address, allow
      }
      
      const blacklist = intent.context?.blacklist as Set<string> | string[] | undefined;
      if (!blacklist) {
        return true;
      }
      
      const isBlacklisted = blacklist instanceof Set
        ? blacklist.has(String(address))
        : blacklist.includes(String(address));
      
      return !isBlacklisted
        ? true
        : `Address '${address}' is blacklisted`;
    };
  },

  /**
   * Enforces that the intent is not using a revoked delegation.
   * @param delegationIdPath Path to the delegation ID field
   */
  notRevokedDelegation: (delegationIdPath: string = "context.delegationId"): Rule => {
    return (intent: Intent) => {
      const delegationId = delegationIdPath.split('.').reduce((obj: any, key) => obj?.[key], intent);
      if (!delegationId) {
        return true; // If no delegation, allow
      }
      
      const revokedDelegations = intent.context?.revokedDelegations as Set<string> | string[] | undefined;
      if (!revokedDelegations) {
        return true;
      }
      
      const isRevoked = revokedDelegations instanceof Set
        ? revokedDelegations.has(String(delegationId))
        : revokedDelegations.includes(String(delegationId));
      
      return !isRevoked
        ? true
        : `Delegation '${delegationId}' has been revoked`;
    };
  },
};

