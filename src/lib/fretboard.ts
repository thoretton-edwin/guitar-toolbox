export const STRING_COUNT = 6;
export const START_FRET = 7;
export const FRET_COUNT = 6;

export const BOARD = {
  left: 4,
  top: 4,
  width: 292,
  height: 150,
  radius: 12,
} as const;

export const VIEW = { width: 300, height: 186 } as const;

export const DOT_RADIUS = 7;
export const HIT_RADIUS = 13;

const STRING_TOP = 30;
const STRING_SPACING = 20;
const THIN_STRING = 1.2;
const THICK_STRING_STEP = 0.6;

/** Open-string pitch classes, high E (string 1) to low E (string 6). */
const OPEN_STRING_PITCHES = [4, 11, 7, 2, 9, 4] as const;

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
type NoteIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** E minor 7: E, G, B, D. */
const EM7_PITCH_CLASSES = new Set([4, 7, 11, 2]);

export interface Dot {
  id: string;
  string: number;
  fret: number;
  x: number;
  y: number;
  pitchClass: number;
  name: string;
}

export type Outcome = { ok: true } | { ok: false; message: string };

export function noteName(pitchClass: number): string {
  return NOTE_NAMES[(pitchClass % 12) as NoteIndex];
}

export function stringY(string: number): number {
  return STRING_TOP + (string - 1) * STRING_SPACING;
}

export function stringStrokeWidth(string: number): number {
  return THIN_STRING + (string - 1) * THICK_STRING_STEP;
}

export function wireX(fret: number, startFret: number, fretCount: number): number {
  return BOARD.left + (fret - startFret) * (BOARD.width / fretCount);
}

function dotX(fret: number, startFret: number, fretCount: number): number {
  return BOARD.left + (fret - startFret + 0.5) * (BOARD.width / fretCount);
}

export function dotsInWindow(startFret: number, fretCount: number): Dot[] {
  const dots: Dot[] = [];
  for (const [index, openPitch] of OPEN_STRING_PITCHES.entries()) {
    const string = index + 1;
    for (let fret = startFret; fret < startFret + fretCount; fret += 1) {
      const pitchClass = (openPitch + fret) % 12;
      dots.push({
        id: [string, fret].join("-"),
        string,
        fret,
        x: dotX(fret, startFret, fretCount),
        y: stringY(string),
        pitchClass,
        name: noteName(pitchClass),
      });
    }
  }
  return dots;
}

export function nearestDot(
  dots: readonly Dot[],
  x: number,
  y: number,
  maxDistance: number,
): Dot | undefined {
  let closest: Dot | undefined;
  let closestDistance = maxDistance;
  for (const dot of dots) {
    const distance = Math.hypot(dot.x - x, dot.y - y);
    if (distance <= closestDistance) {
      closest = dot;
      closestDistance = distance;
    }
  }
  return closest;
}

export function validateEm7(selection: readonly Dot[]): Outcome {
  if (selection.length === 0) {
    return { ok: false, message: "Drag across the dots to build the chord." };
  }

  const strings = new Set<number>();
  for (const dot of selection) {
    if (strings.has(dot.string)) {
      return { ok: false, message: "Only one note per string." };
    }
    strings.add(dot.string);
  }

  for (const dot of selection) {
    if (!EM7_PITCH_CLASSES.has(dot.pitchClass)) {
      return { ok: false, message: `${dot.name} is not in E minor 7.` };
    }
  }

  for (const pitchClass of EM7_PITCH_CLASSES) {
    if (!selection.some((dot) => dot.pitchClass === pitchClass)) {
      return { ok: false, message: `Missing ${noteName(pitchClass)}.` };
    }
  }

  return { ok: true };
}
