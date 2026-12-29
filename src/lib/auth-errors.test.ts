import { describe, expect, it } from "vitest";
import { signupNeedsRecovery } from "./auth-errors";

describe("registration after guest checkout", () => {
  it("offers mailbox recovery for an already registered email", () => {
    expect(signupNeedsRecovery({ code: "user_already_exists", message: "User already registered" }, null)).toBe(true);
  });
  it("offers recovery for an obscured duplicate signup response", () => {
    expect(signupNeedsRecovery(null, { identities: [] })).toBe(true);
  });
  it("keeps normal new-account email confirmation", () => {
    expect(signupNeedsRecovery(null, { identities: [{ provider: "email" }] })).toBe(false);
  });
  it("does not disguise other registration failures as existing accounts", () => {
    expect(signupNeedsRecovery({ code: "weak_password", message: "Weak password" }, null)).toBe(false);
    expect(signupNeedsRecovery(null, null)).toBe(false);
  });
});