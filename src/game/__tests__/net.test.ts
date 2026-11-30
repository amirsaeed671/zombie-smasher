import { describe, expect, it, vi } from "vitest";

// net.ts opens WebRTC peers and reports to Sentry; neither is needed for the code helpers
vi.mock("peerjs", () => ({ default: class {} }));
vi.mock("../telemetry", () => ({ reportNetIssue: vi.fn() }));

const { makeCode, normalizeCode } = await import("../net");

const ROOM_CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}$/;

describe("makeCode", () => {
  it("makes 4-character codes from the unambiguous alphabet", () => {
    for (let i = 0; i < 500; i++) expect(makeCode()).toMatch(ROOM_CODE);
  });

  it("honours a custom length", () => {
    expect(makeCode(6)).toHaveLength(6);
  });
});

describe("normalizeCode", () => {
  it("leaves a valid code unchanged", () => {
    for (let i = 0; i < 200; i++) {
      const code = makeCode();
      expect(normalizeCode(code)).toBe(code);
    }
  });

  it("uppercases and strips spaces and punctuation", () => {
    expect(normalizeCode(" ab-cd ")).toBe("ABCD");
  });

  it("maps look-alike characters onto the alphabet", () => {
    expect(normalizeCode("o0")).toBe("QQ");
    expect(normalizeCode("1il")).toBe("JJJ");
  });

  it("caps the code at 4 characters", () => {
    expect(normalizeCode("ABCDEFG")).toBe("ABCD");
  });
});
