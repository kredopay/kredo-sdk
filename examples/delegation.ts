import { DelegationManager } from "../src/core/Delegation";
import { Policy } from "../src/core/Policy";
import { StandardRules } from "../src/rules/StandardRules";
import { TimeRules } from "../src/rules/TimeRules";
import { IntentBuilder } from "../src/utils/IntentBuilder";

// ==========================================
// Scenario: Delegated Permissions
// ==========================================

// In Kredo, permissions can be delegated without transferring ownership.
// This example shows how to use the DelegationManager.

const manager = new DelegationManager();

// 1. Create a delegation for a child account
const childDelegation = {
  id: "delegation-child-001",
  policy: new Policy("ChildSpending")
    .addRule(StandardRules.maxAmount(50))
    .addRule(StandardRules.allowAction("SPEND"))
    .addRule(TimeRules.businessHours())
    .addRule(StandardRules.expiresAt(Date.now() + 7 * 24 * 60 * 60 * 1000)), // 7 days
  createdAt: Date.now(),
  expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  metadata: {
    delegatee: "child-account-123",
    purpose: "Allowance",
  },
};

// 2. Create a delegation for an AI agent
const agentDelegation = {
  id: "delegation-agent-001",
  policy: new Policy("AgentSpending")
    .addRule(StandardRules.maxAmount(200))
    .addRule(StandardRules.allowAction("SPEND"))
    .addRule(StandardRules.inList("context.category", ["Compute", "Storage"]))
    .addRule(StandardRules.expiresAt(Date.now() + 24 * 60 * 60 * 1000)), // 24 hours
  createdAt: Date.now(),
  expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  metadata: {
    delegatee: "ai-agent-456",
    purpose: "Resource procurement",
  },
};

// Register delegations
manager.register(childDelegation);
manager.register(agentDelegation);

// ==========================================
// Test Cases
// ==========================================

function test(name: string, intent: any) {
  console.log(`\n--- ${name} ---`);
  const result = manager.authorizeWithDelegation(intent);
  console.log(`Allowed? ${result.allowed}`);
  if (!result.allowed) {
    result.reasons.forEach(r => console.log(`   ❌ ${r}`));
  }
}

// Case A: Valid child spending (within limits)
const validChildIntent = IntentBuilder.create()
  .id("tx-1")
  .action("SPEND")
  .amount(30)
  .context("delegationId", "delegation-child-001")
  .timestamp(new Date().setUTCHours(14, 0, 0, 0)) // Business hours
  .build();

test("Valid Child Spending", validChildIntent);

// Case B: Child spending exceeds limit (invalid)
const exceedsLimitIntent = IntentBuilder.create()
  .id("tx-2")
  .action("SPEND")
  .amount(75) // Exceeds 50 limit
  .context("delegationId", "delegation-child-001")
  .timestamp(new Date().setUTCHours(14, 0, 0, 0))
  .build();

test("Child Exceeds Limit", exceedsLimitIntent);

// Case C: Valid agent spending (correct category)
const validAgentIntent = IntentBuilder.create()
  .id("tx-3")
  .action("SPEND")
  .amount(150)
  .context("delegationId", "delegation-agent-001")
  .context("category", "Compute")
  .timestamp(Date.now())
  .build();

test("Valid Agent Spending", validAgentIntent);

// Case D: Agent spending wrong category (invalid)
const wrongCategoryIntent = IntentBuilder.create()
  .id("tx-4")
  .action("SPEND")
  .amount(100)
  .context("delegationId", "delegation-agent-001")
  .context("category", "Entertainment") // Not allowed
  .timestamp(Date.now())
  .build();

test("Agent Wrong Category", wrongCategoryIntent);

// Case E: Revoke a delegation
console.log("\n--- Revoking Delegation ---");
const revoked = manager.revoke("delegation-child-001");
console.log(`Revoked? ${revoked}`);

const revokedIntent = IntentBuilder.create()
  .id("tx-5")
  .action("SPEND")
  .amount(20)
  .context("delegationId", "delegation-child-001")
  .timestamp(Date.now())
  .build();

test("Revoked Delegation", revokedIntent);

// Case F: List active delegations
console.log("\n--- Active Delegations ---");
const active = manager.listActive();
console.log(`Active delegations: ${active.length}`);
active.forEach(d => {
  console.log(`  - ${d.id}: ${d.metadata?.purpose || 'No purpose'}`);
});

