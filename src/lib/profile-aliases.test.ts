import { describe, expect, it } from "vitest";
import { profileAliasTarget } from "./profile-aliases";

describe("Profile link aliases", () => {
  it("sends the printed editor link to the real profile", () => {
    expect(profileAliasTarget("edyta")).toBe("paniodangielskiego");
  });

  it("ignores case and surrounding spaces", () => {
    expect(profileAliasTarget("  Edyta ")).toBe("paniodangielskiego");
  });

  it("leaves real and unknown profiles alone", () => {
    expect(profileAliasTarget("paniodangielskiego")).toBeNull();
    expect(profileAliasTarget("sukces_hub")).toBeNull();
    expect(profileAliasTarget("")).toBeNull();
  });
});
