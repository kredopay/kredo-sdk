import { AuthorizationEngine } from "../src/engine/AuthorizationEngine";
import { Policy } from "../src/core/Policy";
import { RateLimitRules } from "../src/rules/RateLimitRules";
import { IntentBuilder } from "../src/utils/IntentBuilder";

// ==========================================
// Scenario: Rate Limiting for Spending
// ==========================================

// Note: Rate limiting requires state tracking via context.
// In a real application, you would maintain this state externally
// and pass it in the intent context.

// 1. Daily Rate Limit Policy
const dailyLimitPolicy = new Policy("DailyLimit")
  .addRule(RateLimitRules.maxPerDay(5)) // Max 5 transactions per day
  .addRule(RateLimitRules.maxSpendingPerDay(1000)); // Max $1000 per day

// 2. Hourly Rate Limit Policy
const hourlyLimitPolicy = new Policy("HourlyLimit")
  .addRule(RateLimitRules.maxPerHour(3)) // Max 3 transactions per hour
  .addRule(RateLimitRules.maxPerMinute(1)); // Max 1 transaction per minute

// 3. Per-Transaction Limit Policy
const transactionLimitPolicy = new Policy("TransactionLimit")
  .addRule(RateLimitRules.maxPerTransaction(500)); // Max $500 per transaction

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

// Case A: Within daily limit (valid)
const dayStart = new Date().setUTCHours(0, 0, 0, 0);
const withinLimitIntent = IntentBuilder.create()
  .id("tx-1")
  .action("SPEND")
  .amount(200)
  .withContext({
    rateLimitState: {
      perDay: { count: 3, windowStart: dayStart },
      dailySpent: { amount: 400, windowStart: dayStart },
    },
  })
  .build();

test("Within Daily Limit", withinLimitIntent, dailyLimitPolicy);

// Case B: Exceeds daily transaction count (invalid)
const exceedsCountIntent = IntentBuilder.create()
  .id("tx-2")
  .action("SPEND")
  .amount(50)
  .withContext({
    rateLimitState: {
      perDay: { count: 5, windowStart: dayStart }, // Already at limit
      dailySpent: { amount: 500, windowStart: dayStart },
    },
  })
  .build();

test("Exceeds Daily Count", exceedsCountIntent, dailyLimitPolicy);

// Case C: Exceeds daily spending limit (invalid)
const exceedsSpendingIntent = IntentBuilder.create()
  .id("tx-3")
  .action("SPEND")
  .amount(700) // Would make total 1100, exceeding 1000 limit
  .withContext({
    rateLimitState: {
      perDay: { count: 2, windowStart: dayStart },
      dailySpent: { amount: 400, windowStart: dayStart },
    },
  })
  .build();

test("Exceeds Daily Spending", exceedsSpendingIntent, dailyLimitPolicy);

// Case D: Within per-transaction limit (valid)
const withinTransactionLimitIntent = IntentBuilder.create()
  .id("tx-4")
  .action("SPEND")
  .amount(300)
  .build();

test("Within Transaction Limit", withinTransactionLimitIntent, transactionLimitPolicy);

// Case E: Exceeds per-transaction limit (invalid)
const exceedsTransactionLimitIntent = IntentBuilder.create()
  .id("tx-5")
  .action("SPEND")
  .amount(600) // Exceeds 500 limit
  .build();

test("Exceeds Transaction Limit", exceedsTransactionLimitIntent, transactionLimitPolicy);

