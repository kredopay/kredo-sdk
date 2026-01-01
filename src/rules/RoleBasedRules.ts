import { Rule, Intent } from "../core/types";
import { Logic } from "./Logic";

/**
 * Role-based access control (RBAC) rules for authorization policies.
 * Supports hierarchical roles, role inheritance, and permission mapping.
 */
export const RoleBasedRules = {
  /**
   * Enforces that the intent is from a user with one of the allowed roles.
   * @param allowedRoles Array of role identifiers
   */
  hasRole: (allowedRoles: string[]): Rule => {
    return (intent: Intent) => {
      const role = intent.context?.role as string | undefined;
      if (!role) {
        return "Role is required in context";
      }
      return allowedRoles.includes(role)
        ? true
        : `Role '${role}' is not in allowed list: [${allowedRoles.join(', ')}]`;
    };
  },

  /**
   * Enforces that the intent is from a user with a specific role hierarchy.
   * Higher roles inherit permissions from lower roles.
   * @param roleHierarchy Object mapping roles to their level (higher = more permissions)
   * @param minimumLevel Minimum level required
   */
  hasMinimumRoleLevel: (roleHierarchy: Record<string, number>, minimumLevel: number): Rule => {
    return (intent: Intent) => {
      const role = intent.context?.role as string | undefined;
      if (!role) {
        return "Role is required in context";
      }
      
      const roleLevel = roleHierarchy[role];
      if (roleLevel === undefined) {
        return `Role '${role}' is not defined in hierarchy`;
      }
      
      return roleLevel >= minimumLevel
        ? true
        : `Role '${role}' (level ${roleLevel}) does not meet minimum level ${minimumLevel}`;
    };
  },

  /**
   * Enforces that the intent is from a user with specific permissions.
   * @param requiredPermissions Array of permission identifiers
   */
  hasPermission: (requiredPermissions: string[]): Rule => {
    return (intent: Intent) => {
      const permissions = intent.context?.permissions as string[] | undefined;
      if (!permissions || !Array.isArray(permissions)) {
        return "Permissions array is required in context";
      }
      
      const missing = requiredPermissions.filter(perm => !permissions.includes(perm));
      return missing.length === 0
        ? true
        : `Missing required permissions: ${missing.join(', ')}`;
    };
  },

  /**
   * Enforces that the intent is from a user with ANY of the required permissions.
   * @param anyOfPermissions Array of permission identifiers (at least one required)
   */
  hasAnyPermission: (anyOfPermissions: string[]): Rule => {
    return (intent: Intent) => {
      const permissions = intent.context?.permissions as string[] | undefined;
      if (!permissions || !Array.isArray(permissions)) {
        return "Permissions array is required in context";
      }
      
      const hasAny = anyOfPermissions.some(perm => permissions.includes(perm));
      return hasAny
        ? true
        : `None of the required permissions found: [${anyOfPermissions.join(', ')}]`;
    };
  },

  /**
   * Enforces role-based amount limits.
   * @param roleLimits Object mapping roles to their maximum allowed amounts
   */
  roleBasedAmountLimit: (roleLimits: Record<string, number>): Rule => {
    return (intent: Intent) => {
      const role = intent.context?.role as string | undefined;
      if (!role) {
        return "Role is required in context";
      }
      
      const limit = roleLimits[role];
      if (limit === undefined) {
        return `No amount limit defined for role '${role}'`;
      }
      
      if (intent.amount === undefined) {
        return "Amount is required";
      }
      
      return intent.amount <= limit
        ? true
        : `Amount ${intent.amount} exceeds limit ${limit} for role '${role}'`;
    };
  },

  /**
   * Enforces that the intent is from a user with a specific department or organization.
   * @param allowedDepartments Array of department identifiers
   */
  inDepartment: (allowedDepartments: string[]): Rule => {
    return (intent: Intent) => {
      const department = intent.context?.department as string | undefined;
      if (!department) {
        return "Department is required in context";
      }
      return allowedDepartments.includes(department)
        ? true
        : `Department '${department}' is not in allowed list: [${allowedDepartments.join(', ')}]`;
    };
  },
};

