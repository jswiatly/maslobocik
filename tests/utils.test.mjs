import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { formatTime } = require("../utils/timeUtils");

describe("formatTime", () => {
  it("formats seconds as a Polish duration", () => {
    expect(formatTime(3661)).toBe("1 godzina i 1 minuta i 1 sekunda");
  });

  it("uses a fallback for zero seconds", () => {
    expect(formatTime(0)).toBe("0 sekund");
  });

  it("rejects negative durations", () => {
    expect(() => formatTime(-1)).toThrow(
      "Podana wartość musi być dodatnią liczbą całkowitą.",
    );
  });
});
