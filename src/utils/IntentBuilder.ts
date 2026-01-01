import { Intent } from "../core/types";

/**
 * Builder pattern for creating Intents with validation.
 */
export class IntentBuilder<TContext = Record<string, any>> {
  private intent: Partial<Intent<TContext>> = {
    context: {} as TContext,
  };

  /**
   * Sets the intent ID.
   */
  id(id: string): IntentBuilder<TContext> {
    this.intent.id = id;
    return this;
  }

  /**
   * Sets the action.
   */
  action(action: string): IntentBuilder<TContext> {
    this.intent.action = action;
    return this;
  }

  /**
   * Sets the amount.
   */
  amount(amount: number): IntentBuilder<TContext> {
    this.intent.amount = amount;
    return this;
  }

  /**
   * Sets the resource.
   */
  resource(resource: string): IntentBuilder<TContext> {
    this.intent.resource = resource;
    return this;
  }

  /**
   * Sets the timestamp (defaults to now if not set).
   */
  timestamp(timestamp: number): IntentBuilder<TContext> {
    this.intent.timestamp = timestamp;
    return this;
  }

  /**
   * Sets a context field.
   */
  context<K extends keyof TContext>(key: K, value: TContext[K]): IntentBuilder<TContext>;
  context(key: string, value: any): IntentBuilder<TContext>;
  context(key: string, value: any): IntentBuilder<TContext> {
    if (!this.intent.context) {
      this.intent.context = {} as TContext;
    }
    (this.intent.context as any)[key] = value;
    return this;
  }

  /**
   * Sets multiple context fields at once.
   */
  withContext(context: Partial<TContext>): IntentBuilder<TContext> {
    this.intent.context = { ...this.intent.context, ...context } as TContext;
    return this;
  }

  /**
   * Builds and validates the intent.
   * @throws Error if required fields are missing
   */
  build(): Intent<TContext> {
    // Set default timestamp if not provided
    if (!this.intent.timestamp) {
      this.intent.timestamp = Date.now();
    }

    // Validate required fields
    if (!this.intent.id) {
      throw new Error("Intent ID is required");
    }
    if (!this.intent.action) {
      throw new Error("Intent action is required");
    }
    if (!this.intent.context) {
      this.intent.context = {} as TContext;
    }

    return this.intent as Intent<TContext>;
  }

  /**
   * Creates a new IntentBuilder instance.
   */
  static create<TContext = Record<string, any>>(): IntentBuilder<TContext> {
    return new IntentBuilder<TContext>();
  }
}

/**
 * Validates an intent structure.
 */
export class IntentValidator {
  /**
   * Validates that an intent has all required fields.
   */
  static validate(intent: Partial<Intent>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!intent.id) {
      errors.push("Intent ID is required");
    }
    if (!intent.action) {
      errors.push("Intent action is required");
    }
    if (intent.timestamp === undefined) {
      errors.push("Intent timestamp is required");
    }
    if (intent.timestamp !== undefined && intent.timestamp > Date.now()) {
      errors.push("Intent timestamp cannot be in the future");
    }
    if (intent.amount !== undefined && intent.amount < 0) {
      errors.push("Intent amount cannot be negative");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates that an intent is not expired (if maxAge is provided).
   */
  static validateAge(intent: Intent, maxAgeMs?: number): { valid: boolean; error?: string } {
    if (!maxAgeMs) {
      return { valid: true };
    }

    const age = Date.now() - intent.timestamp;
    if (age > maxAgeMs) {
      return {
        valid: false,
        error: `Intent age ${age}ms exceeds maximum ${maxAgeMs}ms`,
      };
    }

    return { valid: true };
  }
}

