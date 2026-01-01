import { AuthorizationEngine } from "../src/engine/AuthorizationEngine";
import { Policy } from "../src/core/Policy";
import { StandardRules } from "../src/rules/StandardRules";
import type { Intent } from "../src/core/types";

// ==========================================
// Scenario: AI Agent Subscription Spending
// ==========================================

// 1. Define the Policy
// "Agents can spend up to $100 on 'Compute' or 'Storage' resources"
const agentSpendingPolicy = new Policy("AI_Agent_Resource_Allowance")
  .addRule(StandardRules.maxAmount(100))
  .addRule(StandardRules.allowAction("PURCHASE"))
  // Custom Rule: Must be a specific category
  .addRule((intent) => {
    const validCategories = ["Compute", "Storage"];
    const category = intent.context.category;
    return validCategories.includes(category) 
      ? true 
      : `Invalid category '${category}'. Must be one of: ${validCategories.join(", ")}`;
  });

// 2. Valid Intent
const validIntent: Intent = {
  id: "intent-001",
  action: "PURCHASE",
  amount: 45.50,
  context: { category: "Compute" },
  timestamp: Date.now(),
};

// 3. Invalid Intent (Too expensive)
const expensiveIntent: Intent = {
  id: "intent-002",
  action: "PURCHASE",
  amount: 150.00,
  context: { category: "Storage" },
  timestamp: Date.now(),
};

// 4. Invalid Intent (Wrong Category)
const wrongCategoryIntent: Intent = {
  id: "intent-003",
  action: "PURCHASE",
  amount: 10.00,
  context: { category: "Beer" },
  timestamp: Date.now(),
};

console.log("--- Evaluating Valid Intent ---");
const r1 = AuthorizationEngine.authorize(validIntent, agentSpendingPolicy);
console.log(`Allowed? ${r1.allowed}`);
if (!r1.allowed) console.log(r1.reasons);

console.log("\n--- Evaluating Expensive Intent ---");
const r2 = AuthorizationEngine.authorize(expensiveIntent, agentSpendingPolicy);
console.log(`Allowed? ${r2.allowed}`); // Should be false
if (!r2.allowed) console.log("Reasons:", r2.reasons);

console.log("\n--- Evaluating Wrong Category Intent ---");
const r3 = AuthorizationEngine.authorize(wrongCategoryIntent, agentSpendingPolicy);
console.log(`Allowed? ${r3.allowed}`); // Should be false
if (!r3.allowed) console.log("Reasons:", r3.reasons);
