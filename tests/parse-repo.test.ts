import { describe, expect, it } from "vitest";
import { parseRepo } from "../src/github/parse-repo.js";

describe("parseRepo", () => {
  it("parses owner/repo", () => {
    expect(parseRepo("907jyj-jung/with-grok-builder")).toEqual({
      owner: "907jyj-jung",
      repo: "with-grok-builder",
    });
  });

  it("parses github URLs and strips .git", () => {
    expect(
      parseRepo("https://github.com/907jyj-jung/with-grok-builder.git"),
    ).toEqual({
      owner: "907jyj-jung",
      repo: "with-grok-builder",
    });
  });

  it("rejects invalid input", () => {
    expect(() => parseRepo("not-a-repo")).toThrow(/Invalid repository/);
  });
});
