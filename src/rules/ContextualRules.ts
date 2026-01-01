import { Rule, Intent } from "../core/types";

/**
 * Contextual rules for authorization policies.
 * Supports merchant restrictions, protocol validation, event-based conditions, and more.
 */
export const ContextualRules = {
  /**
   * Enforces that the intent is for a specific merchant or set of merchants.
   * @param allowedMerchants Array of merchant identifiers
   */
  allowedMerchant: (allowedMerchants: string[]): Rule => {
    return (intent: Intent) => {
      const merchant = intent.context?.merchant as string | undefined;
      if (!merchant) {
        return "Merchant identifier is required in context";
      }
      return allowedMerchants.includes(merchant)
        ? true
        : `Merchant '${merchant}' is not in allowed list: [${allowedMerchants.join(', ')}]`;
    };
  },

  /**
   * Enforces that the intent is for a blocked merchant (blacklist).
   */
  blockedMerchant: (blockedMerchants: string[]): Rule => {
    return (intent: Intent) => {
      const merchant = intent.context?.merchant as string | undefined;
      if (!merchant) {
        return true; // If no merchant specified, allow
      }
      return !blockedMerchants.includes(merchant)
        ? true
        : `Merchant '${merchant}' is blocked`;
    };
  },

  /**
   * Enforces that the intent is executed on a specific protocol or set of protocols.
   * @param allowedProtocols Array of protocol identifiers (e.g., ['ethereum', 'polygon'])
   */
  allowedProtocol: (allowedProtocols: string[]): Rule => {
    return (intent: Intent) => {
      const protocol = intent.context?.protocol as string | undefined;
      if (!protocol) {
        return "Protocol identifier is required in context";
      }
      return allowedProtocols.includes(protocol)
        ? true
        : `Protocol '${protocol}' is not in allowed list: [${allowedProtocols.join(', ')}]`;
    };
  },

  /**
   * Enforces that the intent matches a specific event type.
   * @param allowedEvents Array of event identifiers
   */
  allowedEvent: (allowedEvents: string[]): Rule => {
    return (intent: Intent) => {
      const event = intent.context?.event as string | undefined;
      if (!event) {
        return "Event identifier is required in context";
      }
      return allowedEvents.includes(event)
        ? true
        : `Event '${event}' is not in allowed list: [${allowedEvents.join(', ')}]`;
    };
  },

  /**
   * Enforces that the intent has a specific purpose or category.
   * @param allowedPurposes Array of purpose identifiers
   */
  allowedPurpose: (allowedPurposes: string[]): Rule => {
    return (intent: Intent) => {
      const purpose = intent.context?.purpose as string | undefined;
      if (!purpose) {
        return "Purpose is required in context";
      }
      return allowedPurposes.includes(purpose)
        ? true
        : `Purpose '${purpose}' is not in allowed list: [${allowedPurposes.join(', ')}]`;
    };
  },

  /**
   * Enforces that the intent is blocked for specific purposes (blacklist).
   */
  blockedPurpose: (blockedPurposes: string[]): Rule => {
    return (intent: Intent) => {
      const purpose = intent.context?.purpose as string | undefined;
      if (!purpose) {
        return true; // If no purpose specified, allow
      }
      return !blockedPurposes.includes(purpose)
        ? true
        : `Purpose '${purpose}' is blocked`;
    };
  },

  /**
   * Enforces that the intent includes required context fields.
   * @param requiredFields Array of field paths (e.g., ['merchant', 'purpose', 'context.metadata.id'])
   */
  requireFields: (requiredFields: string[]): Rule => {
    return (intent: Intent) => {
      const missing: string[] = [];
      for (const field of requiredFields) {
        const value = field.split('.').reduce((obj: any, key) => obj?.[key], intent);
        if (value === undefined || value === null) {
          missing.push(field);
        }
      }
      return missing.length === 0
        ? true
        : `Required fields missing: ${missing.join(', ')}`;
    };
  },

  /**
   * Enforces that a context field matches a regex pattern.
   * @param fieldPath Path to the field (e.g., 'context.merchant.id')
   * @param pattern Regex pattern to match
   */
  matchPattern: (fieldPath: string, pattern: RegExp): Rule => {
    return (intent: Intent) => {
      const value = fieldPath.split('.').reduce((obj: any, key) => obj?.[key], intent);
      if (value === undefined || value === null) {
        return `Field '${fieldPath}' is missing`;
      }
      const strValue = String(value);
      return pattern.test(strValue)
        ? true
        : `Field '${fieldPath}' value '${strValue}' does not match pattern ${pattern}`;
    };
  },

  /**
   * Enforces that the intent has specific metadata tags.
   * @param requiredTags Array of tag strings that must all be present
   */
  requireTags: (requiredTags: string[]): Rule => {
    return (intent: Intent) => {
      const tags = intent.context?.tags as string[] | undefined;
      if (!tags || !Array.isArray(tags)) {
        return "Tags array is required in context";
      }
      const missing = requiredTags.filter(tag => !tags.includes(tag));
      return missing.length === 0
        ? true
        : `Required tags missing: ${missing.join(', ')}`;
    };
  },
};

