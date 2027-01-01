import { describe, expect, it } from "vitest";
import { SERVICE_LAUNCH_DATE, LEGAL_REVISION_DATE, REFERRAL_TERMS_EFFECTIVE_DATE } from "./legal-dates";

describe("legal document dates", () => {
  it("uses the launch date confirmed by the operator: 6 November 2026", () => {
    expect(SERVICE_LAUNCH_DATE).toBe("2026-11-06");
  });
  it("keeps the latest revision separate from launch", () => {
    expect(Date.parse(LEGAL_REVISION_DATE)).toBeGreaterThan(Date.parse(SERVICE_LAUNCH_DATE));
  });
  it("gives users at least 14 days before the referral terms apply", () => {
    const noticeDays = (Date.parse(REFERRAL_TERMS_EFFECTIVE_DATE) - Date.parse(LEGAL_REVISION_DATE)) / 86_400_000;
    expect(noticeDays).toBeGreaterThanOrEqual(14);
  });
});
