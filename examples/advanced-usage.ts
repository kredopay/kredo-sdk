import { AuthorizationEngine } from "../src/engine/AuthorizationEngine";
import { Policy } from "../src/core/Policy";
import { StandardRules } from "../src/rules/StandardRules";
import { Logic } from "../src/rules/Logic";
import type { Intent } from "../src/core/types";

// ==========================================
// Scenario: Corporate Spending Policy (RBAC)
// ==========================================

// 1. Define Sub-Policies for Roles

// Interns: < $50, Food only
const internPolicy = new Policy("InternPolicy")
  .addRule(StandardRules.inList("context.role", ["intern"]))
  .addRule(StandardRules.maxAmount(50))
  .addRule(StandardRules.inList("context.category", ["Food"]));

// Managers: < $1000, Food/Travel/Tech
const managerPolicy = new Policy("ManagerPolicy")
  .addRule(StandardRules.inList("context.role", ["manager"]))
  .addRule(StandardRules.maxAmount(1000))
  .addRule(StandardRules.inList("context.category", ["Food", "Travel", "Tech"]));

// Admins: Unlimited, any category
const adminPolicy = new Policy("AdminPolicy")
  .addRule(StandardRules.inList("context.role", ["admin"]));

// 2. Define Global Constraints
const globalConstraints = new Policy("GlobalSafeGuards")
  // No Gambling allowed for anyone
  .addRule(Logic.not(
    StandardRules.inList("context.category", ["Gambling"]),
    "Gambling is strictly prohibited"
  ));

// 3. Compose the Master Policy
// Rule: (Intern OR Manager OR Admin) AND GlobalConstraints
const corporatePolicy = new Policy("CorporateMasterPolicy")
  // Must satisfy Global Constraints
  .addRule(globalConstraints.toRule())
  // Must satisfy ONE of the role policies
  .addRule(Logic.anyOf(
    "User does not match any valid role policy",
    internPolicy.toRule(),
    managerPolicy.toRule(),
    adminPolicy.toRule()
  ));

// ==========================================
// Test Cases
// ==========================================

function check(name: string, intent: Intent) {
  console.log(`\n--- ${name} ---`);
  const result = AuthorizationEngine.authorize(intent, corporatePolicy);
  console.log(`Allowed? ${result.allowed}`);
  if (!result.allowed) {
    result.reasons.forEach(r => console.log(`   ❌ ${r}`));
  }
}

// Case A: Intern Buying Lunch (Valid)
check("Intern Lunch", {
  id: "tx-1", action: "SPEND", amount: 20, timestamp: Date.now(),
  context: { role: "intern", category: "Food" }
});

// Case B: Intern buying Laptop (Invalid Category)
check("Intern Laptop", {
  id: "tx-2", action: "SPEND", amount: 200, timestamp: Date.now(),
  context: { role: "intern", category: "Tech" }
});

// Case C: Manager buying Laptop (Valid)
check("Manager Laptop", {
  id: "tx-3", action: "SPEND", amount: 900, timestamp: Date.now(),
  context: { role: "manager", category: "Tech" }
});

// Case D: Admin Gambling (Invalid Global Constraint)
check("Admin Gambling", {
  id: "tx-4", action: "SPEND", amount: 5000, timestamp: Date.now(),
  context: { role: "admin", category: "Gambling" }
});
