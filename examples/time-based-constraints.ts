import { AuthorizationEngine } from "../src/engine/AuthorizationEngine";
import { Policy } from "../src/core/Policy";
import { TimeRules } from "../src/rules/TimeRules";
import { IntentBuilder } from "../src/utils/IntentBuilder";

// ==========================================
// Scenario: Time-Based Spending Constraints
// ==========================================

// 1. Business Hours Only Policy
const businessHoursPolicy = new Policy("BusinessHoursOnly")
  .addRule(TimeRules.businessHours()) // 9 AM - 5 PM, Monday-Friday
  .addRule(TimeRules.timeWindow(9, 17)); // Additional explicit window

// 2. Weekend Only Policy
const weekendPolicy = new Policy("WeekendOnly")
  .addRule(TimeRules.allowedDays([0, 6])); // Sunday and Saturday

// 3. Time Window Policy (9 AM to 5 PM)
const timeWindowPolicy = new Policy("TimeWindow")
  .addRule(TimeRules.timeWindow(9, 17));

// 4. Date Range Policy
const dateRangePolicy = new Policy("DateRange")
  .addRule(TimeRules.dateRange(
    Date.now(), // Start now
    Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days from now
  ));

// 5. Maximum Age Policy (intent must be used within 1 hour)
const maxAgePolicy = new Policy("MaxAge")
  .addRule(TimeRules.maxAge(3600000)); // 1 hour

// ==========================================
// Test Cases
// ==========================================

function test(name: string, intent: any, policy: Policy) {
  console.log(`\n--- ${name} ---`);
  const result = AuthorizationEngine.authorize(intent, policy);
  console.log(`Allowed? ${result.allowed}`);
  if (!result.allowed) {
    result.reasons.forEach(r => console.log(`   ❌ ${r}`));
  }
}

// Case A: Business hours intent (valid)
const businessHoursIntent = IntentBuilder.create()
  .id("tx-1")
  .action("SPEND")
  .amount(100)
  .timestamp(new Date().setUTCHours(14, 0, 0, 0)) // 2 PM
  .build();

test("Business Hours Intent", businessHoursIntent, businessHoursPolicy);

// Case B: Weekend intent (valid for weekend policy)
const weekendIntent = IntentBuilder.create()
  .id("tx-2")
  .action("SPEND")
  .amount(50)
  .timestamp(new Date().setUTCDay(0).setUTCHours(12, 0, 0, 0)) // Sunday noon
  .build();

test("Weekend Intent", weekendIntent, weekendPolicy);

// Case C: After hours intent (invalid)
const afterHoursIntent = IntentBuilder.create()
  .id("tx-3")
  .action("SPEND")
  .amount(75)
  .timestamp(new Date().setUTCHours(20, 0, 0, 0)) // 8 PM
  .build();

test("After Hours Intent", afterHoursIntent, businessHoursPolicy);

// Case D: Fresh intent (valid for max age)
const freshIntent = IntentBuilder.create()
  .id("tx-4")
  .action("SPEND")
  .amount(25)
  .timestamp(Date.now() - 30 * 60 * 1000) // 30 minutes ago
  .build();

test("Fresh Intent", freshIntent, maxAgePolicy);

// Case E: Stale intent (invalid for max age)
const staleIntent = IntentBuilder.create()
  .id("tx-5")
  .action("SPEND")
  .amount(25)
  .timestamp(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
  .build();

test("Stale Intent", staleIntent, maxAgePolicy);

