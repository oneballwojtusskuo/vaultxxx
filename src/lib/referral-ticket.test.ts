import { describe, expect, it } from "vitest";
import { createReferralTicket, verifyReferralTicket } from "./referral-ticket";

const secret = "test-secret";
const product = "11111111-1111-4111-8111-111111111111";
const otherProduct = "22222222-2222-4222-8222-222222222222";
const referrer = "33333333-3333-4333-8333-333333333333";
const attacker = "44444444-4444-4444-8444-444444444444";
const day = 24 * 60 * 60 * 1000;

describe("referral ticket", () => {
  it("credits the referrer for 30 days after the link was opened", async () => {
    const ticket = await createReferralTicket(secret, product, referrer, 0);
    expect(await verifyReferralTicket(secret, ticket, product, 29 * day)).toBe(referrer);
    expect(await verifyReferralTicket(secret, ticket, product, 31 * day)).toBeNull();
  });
  it("rejects a swapped referrer, a bare account id and another product", async () => {
    const ticket = await createReferralTicket(secret, product, referrer);
    expect(await verifyReferralTicket(secret, ticket.replace(referrer, attacker), product)).toBeNull();
    expect(await verifyReferralTicket(secret, attacker, product)).toBeNull();
    expect(await verifyReferralTicket(secret, ticket, otherProduct)).toBeNull();
  });
});
