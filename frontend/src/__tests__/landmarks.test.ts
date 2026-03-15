import { describe, it, expect } from "vitest";
import { normaliseHandLandmarks, combineHolisticLandmarks } from "@/lib/landmarks";

describe("normaliseHandLandmarks", () => {
  it("centres landmarks on wrist (landmark 0)", () => {
    // Create landmarks where wrist is at (1, 2, 3)
    const landmarks = new Array(63).fill(0);
    landmarks[0] = 1; landmarks[1] = 2; landmarks[2] = 3; // wrist
    landmarks[3] = 2; landmarks[4] = 3; landmarks[5] = 4; // landmark 1

    const result = normaliseHandLandmarks(landmarks);

    // Wrist should be at origin
    expect(result[0]).toBeCloseTo(0);
    expect(result[1]).toBeCloseTo(0);
    expect(result[2]).toBeCloseTo(0);
  });

  it("produces 63 floats output", () => {
    const landmarks = Array.from({ length: 63 }, (_, i) => i * 0.01);
    const result = normaliseHandLandmarks(landmarks);
    expect(result).toHaveLength(63);
  });

  it("throws on wrong length", () => {
    expect(() => normaliseHandLandmarks([1, 2, 3])).toThrow("Expected 63");
  });

  it("handles all-zero landmarks without crashing", () => {
    const landmarks = new Array(63).fill(0);
    const result = normaliseHandLandmarks(landmarks);
    expect(result).toHaveLength(63);
  });

  it("is scale invariant", () => {
    const base = Array.from({ length: 63 }, (_, i) => i * 0.01);
    const scaled = base.map((v) => v * 5);

    const normBase = normaliseHandLandmarks(base);
    const normScaled = normaliseHandLandmarks(scaled);

    for (let i = 0; i < 63; i++) {
      expect(normBase[i]).toBeCloseTo(normScaled[i], 4);
    }
  });

  it("is translation invariant", () => {
    const base = Array.from({ length: 63 }, (_, i) => i * 0.01);
    const shifted = base.map((v) => v + 100);

    const normBase = normaliseHandLandmarks(base);
    const normShifted = normaliseHandLandmarks(shifted);

    for (let i = 0; i < 63; i++) {
      expect(normBase[i]).toBeCloseTo(normShifted[i], 4);
    }
  });
});

describe("combineHolisticLandmarks", () => {
  it("returns 225 floats", () => {
    const result = combineHolisticLandmarks(null, null, null);
    expect(result).toHaveLength(225);
  });

  it("fills zeros for missing hands", () => {
    const result = combineHolisticLandmarks(null, null, null);
    expect(result.every((v) => v === 0)).toBe(true);
  });

  it("places left hand at indices 0-62", () => {
    const leftHand = Array.from({ length: 63 }, () => 1.0);
    const result = combineHolisticLandmarks(leftHand, null, null);
    expect(result[0]).toBe(1.0);
    expect(result[62]).toBe(1.0);
    expect(result[63]).toBe(0); // pose starts here
  });

  it("places pose at indices 63-161", () => {
    const pose = Array.from({ length: 99 }, () => 2.0);
    const result = combineHolisticLandmarks(null, pose, null);
    expect(result[63]).toBe(2.0);
    expect(result[161]).toBe(2.0);
    expect(result[162]).toBe(0); // right hand starts here
  });

  it("places right hand at indices 162-224", () => {
    const rightHand = Array.from({ length: 63 }, () => 3.0);
    const result = combineHolisticLandmarks(null, null, rightHand);
    expect(result[162]).toBe(3.0);
    expect(result[224]).toBe(3.0);
  });

  it("combines all three correctly", () => {
    const left = Array.from({ length: 63 }, () => 1.0);
    const pose = Array.from({ length: 99 }, () => 2.0);
    const right = Array.from({ length: 63 }, () => 3.0);
    const result = combineHolisticLandmarks(left, pose, right);

    expect(result[0]).toBe(1.0);     // left hand
    expect(result[63]).toBe(2.0);    // pose
    expect(result[162]).toBe(3.0);   // right hand
  });
});
