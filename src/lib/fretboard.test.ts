import {
  BOARD,
  dotsInWindow,
  HIT_RADIUS,
  nearestDot,
  noteName,
  stringStrokeWidth,
  stringY,
  validateEm7,
  wireX,
} from "./fretboard";
import type { Dot } from "./fretboard";

const STEP = BOARD.width / 6;

function makeDot(pitchClass: number, string = 1): Dot {
  return {
    id: [string, pitchClass].join("-"),
    string,
    fret: 7,
    x: 0,
    y: 0,
    pitchClass,
    name: noteName(pitchClass),
  };
}

describe("noteName", () => {
  it("maps every pitch class to a note name", () => {
    expect(noteName(0)).toBe("C");
    expect(noteName(4)).toBe("E");
    expect(noteName(11)).toBe("B");
  });

  it("wraps pitch classes past an octave", () => {
    expect(noteName(12)).toBe("C");
    expect(noteName(16)).toBe("E");
  });
});

describe("dotsInWindow", () => {
  it("builds a dot for every string and fret", () => {
    const dots = dotsInWindow(7, 6);

    expect(dots).toHaveLength(36);
    expect(dots[0]).toMatchObject({ id: "1-7", string: 1, fret: 7, name: "B", y: 30 });
    expect(dots.at(-1)).toMatchObject({ id: "6-12", string: 6, fret: 12, name: "E", y: 130 });
  });

  it("places dot centres halfway between fret wires", () => {
    const dots = dotsInWindow(7, 6);

    expect(dots[0]?.x).toBeCloseTo(BOARD.left + 0.5 * STEP);
    expect(dots.at(-1)?.x).toBeCloseTo(BOARD.left + 5.5 * STEP);
  });
});

describe("geometry", () => {
  it("puts the first wire on the left edge and the last on the right edge", () => {
    expect(wireX(7, 7, 6)).toBe(BOARD.left);
    expect(wireX(13, 7, 6)).toBeCloseTo(BOARD.left + BOARD.width);
  });

  it("keeps six evenly spaced wires", () => {
    const gap = wireX(8, 7, 6) - wireX(7, 7, 6);

    expect(gap).toBeCloseTo(STEP);
  });

  it("spaces the strings from top to bottom", () => {
    expect(stringY(1)).toBe(30);
    expect(stringY(6)).toBe(130);
  });

  it("makes the low E thicker than the high E", () => {
    expect(stringStrokeWidth(1)).toBeCloseTo(1.2);
    expect(stringStrokeWidth(6)).toBeCloseTo(4.2);
  });
});

describe("nearestDot", () => {
  const dots = dotsInWindow(7, 6);
  const target = dots[0];

  it("returns the closest dot inside the hit radius", () => {
    expect(target).toBeDefined();
    const found = nearestDot(dots, (target?.x ?? 0) + 3, (target?.y ?? 0) + 2, HIT_RADIUS);

    expect(found).toBe(target);
  });

  it("ignores dots beyond the hit radius", () => {
    expect(nearestDot(dots, -50, -50, HIT_RADIUS)).toBeUndefined();
  });

  it("accepts a dot exactly on the hit radius", () => {
    expect(nearestDot(dots, (target?.x ?? 0) + HIT_RADIUS, target?.y ?? 0, HIT_RADIUS)).toBe(
      target,
    );
  });
});

describe("validateEm7", () => {
  it("asks for input when nothing is selected", () => {
    expect(validateEm7([])).toEqual({
      ok: false,
      message: "Drag across the dots to build the chord.",
    });
  });

  it("rejects two notes on the same string", () => {
    const result = validateEm7([makeDot(4, 1), makeDot(7, 1)]);

    expect(result).toEqual({ ok: false, message: "Only one note per string." });
  });

  it("names the note that is outside the chord", () => {
    const result = validateEm7([makeDot(4), makeDot(7, 2), makeDot(11, 3), makeDot(5, 4)]);

    expect(result).toEqual({ ok: false, message: "F is not in E minor 7." });
  });

  it("names the missing chord tone", () => {
    const result = validateEm7([makeDot(4), makeDot(7, 2), makeDot(11, 3)]);

    expect(result).toEqual({ ok: false, message: "Missing D." });
  });

  it("accepts a voicing with every chord tone", () => {
    const result = validateEm7([makeDot(4), makeDot(11, 2), makeDot(2, 3), makeDot(7, 4)]);

    expect(result).toEqual({ ok: true });
  });

  it("accepts a voicing that repeats a chord tone", () => {
    const result = validateEm7([
      makeDot(4, 5),
      makeDot(11, 4),
      makeDot(2, 3),
      makeDot(7, 2),
      makeDot(11, 1),
    ]);

    expect(result).toEqual({ ok: true });
  });
});
