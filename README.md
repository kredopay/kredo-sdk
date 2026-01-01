# Kredo Authorization SDK

> **"Identity is a Proof, not a Profile."**

A minimalist, stateless, and opinionated TypeScript SDK for **Intent-Based Authorization**.
Designed for the Kredo ecosystem, it rejects the concept of accounts and balances in favor of **Intent + Policy** evaluation.

## Core Philosophy

1.  **Authorization-based**: We don't check if you _have_ money. We check if you are _allowed_ to spend it.
2.  **Stateless**: The engine does not look up databases or blockchains. It is a pure function.
3.  **Accountless**: No user IDs, wallet addresses, or balance checks exist in the core logic.

## Installation

```bash
npm install kredo-sdk
# or
bun add kredo-sdk
```

## Quick Start

```typescript
import { AuthorizationEngine, Policy, StandardRules, Intent } from "kredo-sdk";

// 1. Define a Policy (The Rules)
const microPaymentPolicy = new Policy("MicroPayments")
  .addRule(StandardRules.allowAction("SPEND"))
  .addRule(StandardRules.maxAmount(50))
  .addRule(StandardRules.expiresAt(Date.now() + 3600000)); // Expires in 1 hour

// 2. Create an Intent (The Request)
const intent: Intent = {
  id: "uuid-1234",
  action: "SPEND",
  amount: 25,
  context: { purpose: "coffee" },
  timestamp: Date.now(),
};

// 3. Authorize (The Decision)
const decision = AuthorizationEngine.authorize(intent, microPaymentPolicy);

if (decision.allowed) {
  console.log("✅ Authorization Granted. Proceed to execution.");
} else {
  console.error("❌ Denied:", decision.reasons);
}
```

## Architecture

- **Intent**: A typed definition of _what_ is being requested.
- **Policy**: A composable collection of `Rules`.
- **Engine**: A deterministic evaluator `f(Intent, Policy) -> Result`.

## Features

### Core Components

- **Policy**: Composable rule collections
- **AuthorizationEngine**: Pure function evaluator
- **StandardRules**: Common authorization rules
- **Logic Combinators**: AND, OR, NOT operations for rules

### Advanced Features

- **TimeRules**: Time windows, business hours, date ranges, recurring schedules
- **RateLimitRules**: Per-day, per-hour, per-minute, and spending limits
- **ContextualRules**: Merchant, protocol, event, and purpose-based restrictions
- **RevocationRules**: Blacklists, revocation registries, permission revocation
- **RoleBasedRules**: RBAC with hierarchical roles and permissions
- **IntentBuilder**: Fluent API for building and validating intents
- **DelegationManager**: Delegated permissions without fund ownership
- **PolicyRegistry**: Centralized policy management
- **Batch Authorization**: Authorize multiple intents or policies efficiently

## Usage Examples

### Time-Based Constraints

```typescript
import { Policy, TimeRules } from "kredo-sdk";

const businessHoursPolicy = new Policy("BusinessHours")
  .addRule(TimeRules.businessHours()) // 9 AM - 5 PM, Mon-Fri
  .addRule(TimeRules.timeWindow(9, 17)); // Specific hours

const weekendPolicy = new Policy("WeekendOnly").addRule(
  TimeRules.allowedDays([0, 6])
); // Sunday and Saturday
```

### Rate Limiting

```typescript
import { Policy, RateLimitRules } from "kredo-sdk";

const rateLimitedPolicy = new Policy("RateLimited")
  .addRule(RateLimitRules.maxPerDay(10))
  .addRule(RateLimitRules.maxPerHour(3))
  .addRule(RateLimitRules.maxSpendingPerDay(1000));

// Note: Rate limiting requires state tracking via context
const intent = {
  id: "intent-1",
  action: "SPEND",
  amount: 50,
  context: {
    rateLimitState: {
      perDay: { count: 5, windowStart: Date.now() },
      perHour: { count: 1, windowStart: Date.now() },
      dailySpent: { amount: 200, windowStart: Date.now() },
    },
  },
  timestamp: Date.now(),
};
```

### Contextual Conditions

```typescript
import { Policy, ContextualRules } from "kredo-sdk";

const merchantPolicy = new Policy("MerchantRestrictions")
  .addRule(ContextualRules.allowedMerchant(["merchant-123", "merchant-456"]))
  .addRule(ContextualRules.blockedMerchant(["merchant-bad"]))
  .addRule(ContextualRules.allowedPurpose(["food", "transport"]));

const protocolPolicy = new Policy("ProtocolWhitelist").addRule(
  ContextualRules.allowedProtocol(["ethereum", "polygon"])
);
```

### Role-Based Access Control

```typescript
import { Policy, RoleBasedRules } from "kredo-sdk";

const rbacPolicy = new Policy("RBAC")
  .addRule(RoleBasedRules.hasRole(["admin", "manager"]))
  .addRule(RoleBasedRules.hasPermission(["spend", "delegate"]))
  .addRule(
    RoleBasedRules.roleBasedAmountLimit({
      intern: 50,
      manager: 1000,
      admin: 10000,
    })
  );
```

### Revocation and Blacklists

```typescript
import { Policy, RevocationRules } from "kredo-sdk";

const revocationPolicy = new Policy("RevocationCheck")
  .addRule(RevocationRules.notRevoked("context.identity.id"))
  .addRule(RevocationRules.notBlacklisted("context.address"))
  .addRule(RevocationRules.notRevokedToken("context.permissionToken"));

const intent = {
  id: "intent-1",
  action: "SPEND",
  context: {
    identity: { id: "user-123" },
    revocationRegistry: new Set(["user-456"]), // user-123 is not revoked
  },
  timestamp: Date.now(),
};
```

### Intent Builder

```typescript
import { IntentBuilder } from "kredo-sdk";

const intent = IntentBuilder.create()
  .id("intent-123")
  .action("SPEND")
  .amount(100)
  .resource("pool-xyz")
  .context("purpose", "coffee")
  .context("merchant", "starbucks")
  .withContext({ category: "food", tags: ["urgent"] })
  .build();
```

### Delegated Permissions

```typescript
import { DelegationManager, Policy, StandardRules } from "kredo-sdk";

const manager = new DelegationManager();

// Create a delegation
const delegation = {
  id: "delegation-1",
  policy: new Policy("DelegatedSpending")
    .addRule(StandardRules.maxAmount(500))
    .addRule(StandardRules.expiresAt(Date.now() + 86400000)), // 24 hours
  createdAt: Date.now(),
  expiresAt: Date.now() + 86400000,
};

manager.register(delegation);

// Use delegation in intent
const intent = {
  id: "intent-1",
  action: "SPEND",
  amount: 200,
  context: { delegationId: "delegation-1" },
  timestamp: Date.now(),
};

const result = manager.authorizeWithDelegation(intent);
```

### Policy Registry

```typescript
import { PolicyRegistry, Policy, StandardRules } from "kredo-sdk";

const registry = PolicyRegistry.create();

const policy1 = new Policy("Policy1").addRule(StandardRules.maxAmount(100));

const policy2 = new Policy("Policy2").addRule(StandardRules.maxAmount(200));

registry.register(policy1);
registry.register(policy2);

// Retrieve policies
const retrieved = registry.get("Policy1");
const allPolicies = registry.listPolicies();
```

### Batch Authorization

```typescript
import { AuthorizationEngine, Policy } from "kredo-sdk";

// Authorize against multiple policies (ANY must pass)
const result = AuthorizationEngine.authorizeAny(intent, [
  policy1,
  policy2,
  policy3,
]);

// Authorize against multiple policies (ALL must pass)
const result = AuthorizationEngine.authorizeAll(intent, [policy1, policy2]);

// Authorize multiple intents against one policy
const results = AuthorizationEngine.authorizeBatch(
  [intent1, intent2, intent3],
  policy
);

// Authorize multiple intents against multiple policies
const results = AuthorizationEngine.authorizeBatchAny(
  [intent1, intent2],
  [policy1, policy2]
);
```

### Policy Composition

```typescript
import { Policy, Logic, StandardRules, TimeRules } from "kredo-sdk";

const basePolicy = new Policy("Base")
  .addRule(StandardRules.allowAction("SPEND"))
  .addRule(StandardRules.maxAmount(1000));

const timePolicy = new Policy("TimeConstraints").addRule(
  TimeRules.businessHours()
);

// Compose policies using Logic combinators
const composedPolicy = new Policy("Composed")
  .addRule(basePolicy.toRule())
  .addRule(timePolicy.toRule())
  .addRule(
    Logic.anyOf(
      "Must satisfy one of the following",
      StandardRules.requireContext("category", "food"),
      StandardRules.requireContext("category", "transport")
    )
  );
```

## API Reference

### Core Types

- `Intent<TContext>`: Represents a spending intent
- `Policy<TContext>`: Collection of rules
- `Rule<TContext>`: Function that evaluates an intent
- `AuthorizationResult`: Result of authorization evaluation

### Standard Rules

- `StandardRules.maxAmount(limit)`: Maximum amount limit
- `StandardRules.allowAction(action)`: Action whitelist
- `StandardRules.expiresAt(timestamp)`: Expiration check
- `StandardRules.requireContext(key, value)`: Context validation
- `StandardRules.allowResource(pattern)`: Resource whitelist
- `StandardRules.inList(path, values)`: Value allowlist
- `StandardRules.numericRange(path, min, max)`: Numeric range

### Time Rules

- `TimeRules.timeWindow(startHour, endHour, timezone?)`: Time window
- `TimeRules.allowedDays(days)`: Day-of-week restrictions
- `TimeRules.dateRange(startDate, endDate)`: Date range
- `TimeRules.maxAge(maxAgeMs)`: Maximum intent age
- `TimeRules.businessHours()`: Business hours (9-5, Mon-Fri)

### Rate Limit Rules

- `RateLimitRules.maxPerDay(count)`: Daily limit
- `RateLimitRules.maxPerHour(count)`: Hourly limit
- `RateLimitRules.maxPerMinute(count)`: Per-minute limit
- `RateLimitRules.maxSpendingPerDay(amount)`: Daily spending limit
- `RateLimitRules.maxPerTransaction(amount)`: Per-transaction limit

### Contextual Rules

- `ContextualRules.allowedMerchant(merchants)`: Merchant whitelist
- `ContextualRules.blockedMerchant(merchants)`: Merchant blacklist
- `ContextualRules.allowedProtocol(protocols)`: Protocol whitelist
- `ContextualRules.allowedPurpose(purposes)`: Purpose whitelist
- `ContextualRules.requireFields(fields)`: Required context fields
- `ContextualRules.matchPattern(fieldPath, pattern)`: Regex validation
- `ContextualRules.requireTags(tags)`: Required metadata tags

### Revocation Rules

- `RevocationRules.notRevoked(identityPath)`: Identity revocation check
- `RevocationRules.notRevokedToken(tokenPath)`: Token revocation check
- `RevocationRules.notBlacklisted(addressPath)`: Address blacklist check
- `RevocationRules.notRevokedDelegation(delegationIdPath)`: Delegation revocation

### Role-Based Rules

- `RoleBasedRules.hasRole(roles)`: Role whitelist
- `RoleBasedRules.hasMinimumRoleLevel(hierarchy, minLevel)`: Hierarchical roles
- `RoleBasedRules.hasPermission(permissions)`: Permission check
- `RoleBasedRules.hasAnyPermission(permissions)`: Any permission check
- `RoleBasedRules.roleBasedAmountLimit(limits)`: Role-based amount limits
- `RoleBasedRules.inDepartment(departments)`: Department whitelist

### Logic Combinators

- `Logic.allOf(...rules)`: AND operation
- `Logic.anyOf(errorMsg, ...rules)`: OR operation
- `Logic.not(rule, message?)`: NOT operation

### Authorization Engine

- `AuthorizationEngine.authorize(intent, policy)`: Single authorization
- `AuthorizationEngine.authorizeAny(intent, policies)`: Any policy must pass
- `AuthorizationEngine.authorizeAll(intent, policies)`: All policies must pass
- `AuthorizationEngine.authorizeBatch(intents, policy)`: Batch authorization
- `AuthorizationEngine.authorizeBatchAny(intents, policies)`: Batch with multiple policies

## Best Practices

1. **Stateless Design**: Keep rate limiting state in context, not in the SDK
2. **Policy Composition**: Build complex policies from simple rules
3. **Intent Validation**: Use `IntentBuilder` and `IntentValidator` for type safety
4. **Error Handling**: Always check `AuthorizationResult.reasons` for detailed feedback
5. **Delegation Management**: Use `DelegationManager` for temporary permissions
6. **Policy Registry**: Centralize policy management for large applications


