import { describe, expect, it } from "vitest";
import {
  buildVerificationNotification,
  parseConnectRequirements,
  shouldNotifyConnectVerification,
} from "./connect-requirements";

describe("parseConnectRequirements", () => {
  it("detects currently_due user requirement with deadline", () => {
    const res = parseConnectRequirements({
      requirements: {
        entries: [
          { awaiting_action_from: "user", minimum_deadline: { status: "currently_due" } },
        ],
        summary: { minimum_deadline: { status: "currently_due", time: "2027-01-15T00:00:00.000Z" } },
      },
    });
    expect(res).toEqual({ status: "currently_due", deadline: "2027-01-15T00:00:00.000Z" });
  });

  it("prioritizes past_due over currently_due", () => {
    const res = parseConnectRequirements({
      requirements: {
        entries: [
          { awaiting_action_from: "user", minimum_deadline: { status: "currently_due" } },
          { awaiting_action_from: "user", minimum_deadline: { status: "past_due" } },
        ],
      },
    });
    expect(res.status).toBe("past_due");
  });

  it("ignores entries awaiting Stripe review or eventually_due", () => {
    const res = parseConnectRequirements({
      requirements: {
        entries: [
          { awaiting_action_from: "stripe", minimum_deadline: { status: "currently_due" } },
          { awaiting_action_from: "user", minimum_deadline: { status: "eventually_due" } },
        ],
        summary: { minimum_deadline: { status: "currently_due", time: "2027-01-15T00:00:00.000Z" } },
      },
    });
    expect(res).toEqual({ status: null, deadline: null });
  });

  it("falls back to summary when entries array is absent", () => {
    const res = parseConnectRequirements({
      requirements: {
        summary: { minimum_deadline: { status: "currently_due", time: "2027-01-20T12:00:00.000Z" } },
      },
    });
    expect(res).toEqual({ status: "currently_due", deadline: "2027-01-20T12:00:00.000Z" });
  });
});

describe("shouldNotifyConnectVerification", () => {
  it("notifies once on currently_due and escalates once on past_due", () => {
    expect(shouldNotifyConnectVerification(null, "currently_due")).toBe(true);
    expect(shouldNotifyConnectVerification("currently_due", "currently_due")).toBe(false);
    expect(shouldNotifyConnectVerification("currently_due", "past_due")).toBe(true);
    expect(shouldNotifyConnectVerification("past_due", "past_due")).toBe(false);
    expect(shouldNotifyConnectVerification("past_due", "currently_due")).toBe(false);
    expect(shouldNotifyConnectVerification("currently_due", null)).toBe(false);
  });

  it("builds readable Polish notification with deadline", () => {
    const msg = buildVerificationNotification("currently_due", "2027-01-15T00:00:00.000Z");
    expect(msg.title).toContain("Stripe");
    expect(msg.body).toContain("2027");
  });
});