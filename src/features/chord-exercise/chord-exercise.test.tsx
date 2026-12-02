import { fireEvent, render, screen } from "@testing-library/react";
import { BOARD, FRET_COUNT, START_FRET, stringY } from "../../lib/fretboard";
import { ChordExercise } from "./chord-exercise";

const STEP = BOARD.width / FRET_COUNT;

function point(string: number, fret: number) {
  return {
    clientX: BOARD.left + (fret - START_FRET + 0.5) * STEP,
    clientY: stringY(string),
  };
}

function setupExercise() {
  render(<ChordExercise />);
  const svg = screen.getByRole("group", { name: /guitar fretboard/i });
  svg.setPointerCapture = vi.fn();
  vi.spyOn(svg, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 300,
    bottom: 186,
    width: 300,
    height: 186,
    toJSON: () => ({}),
  });
  return svg;
}

function press(svg: Element, string: number, fret: number) {
  fireEvent.pointerDown(svg, { ...point(string, fret), pointerId: 1 });
}

function move(svg: Element, string: number, fret: number) {
  fireEvent.pointerMove(svg, { ...point(string, fret), pointerId: 1 });
}

function release(svg: Element) {
  fireEvent.pointerUp(svg, { pointerId: 1 });
}

describe("ChordExercise", () => {
  it("marks a dot as soon as a finger lands on it", () => {
    const svg = setupExercise();

    press(svg, 5, 7);

    expect(screen.getByText("E")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "E, string 5, fret 7" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("connects dots dragged over and confirms a complete Em7 voicing", () => {
    const svg = setupExercise();

    press(svg, 5, 7);
    move(svg, 4, 9);
    move(svg, 3, 7);
    move(svg, 2, 8);
    move(svg, 1, 7);
    release(svg);

    expect(screen.getByRole("status")).toHaveTextContent("That's E minor 7.");
    expect(screen.getAllByText("B")).toHaveLength(2);
  });

  it("reports a missing chord tone", () => {
    const svg = setupExercise();

    press(svg, 5, 7);
    move(svg, 4, 9);
    move(svg, 2, 8);
    release(svg);

    expect(screen.getByRole("status")).toHaveTextContent("Missing D.");
  });

  it("reports a note that is outside the chord", () => {
    const svg = setupExercise();

    press(svg, 5, 7);
    move(svg, 4, 9);
    move(svg, 3, 7);
    move(svg, 2, 8);
    move(svg, 1, 8);
    release(svg);

    expect(screen.getByRole("status")).toHaveTextContent("C is not in E minor 7.");
  });

  it("reports two notes on one string", () => {
    const svg = setupExercise();

    press(svg, 6, 8);
    move(svg, 6, 10);
    release(svg);

    expect(screen.getByRole("status")).toHaveTextContent("Only one note per string.");
  });

  it("ignores dots before the finger is down", () => {
    const svg = setupExercise();

    move(svg, 5, 7);

    expect(screen.queryByText("E")).not.toBeInTheDocument();
  });

  it("ignores a press away from every dot", () => {
    const svg = setupExercise();

    fireEvent.pointerDown(svg, { clientX: 280, clientY: 175, pointerId: 1 });
    release(svg);

    expect(screen.getByRole("status")).toHaveTextContent("E minor 7 = E · G · B · D");
  });

  it("ignores a release without a press", () => {
    const svg = setupExercise();

    release(svg);

    expect(screen.getByRole("status")).toHaveTextContent("E minor 7 = E · G · B · D");
  });

  it("does not add the same dot twice", () => {
    const svg = setupExercise();

    press(svg, 5, 7);
    move(svg, 5, 7);
    move(svg, 4, 9);

    expect(screen.getAllByText("E")).toHaveLength(1);
    expect(screen.getAllByText("B")).toHaveLength(1);
  });

  it("removes the last dot when the finger goes back to the previous one", () => {
    const svg = setupExercise();

    press(svg, 5, 7);
    move(svg, 4, 9);
    move(svg, 5, 7);

    expect(screen.getAllByText("E")).toHaveLength(1);
    expect(screen.queryByText("B")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "B, string 4, fret 9" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("keeps earlier dots when the finger jumps past the previous one", () => {
    const svg = setupExercise();

    press(svg, 5, 7);
    move(svg, 4, 9);
    move(svg, 3, 7);
    move(svg, 5, 7);

    expect(screen.getAllByText("E")).toHaveLength(1);
    expect(screen.getAllByText("B")).toHaveLength(1);
    expect(screen.getAllByText("D")).toHaveLength(1);
  });

  it("adds a focused dot with the keyboard and removes it again", () => {
    setupExercise();
    const dot = screen.getByRole("button", { name: "E, string 5, fret 7" });

    fireEvent.keyDown(dot, { key: "Enter" });
    expect(screen.getByText("E")).toBeInTheDocument();

    fireEvent.keyDown(dot, { key: " " });
    expect(screen.queryByText("E")).not.toBeInTheDocument();
  });

  it("ignores other keys", () => {
    setupExercise();
    const dot = screen.getByRole("button", { name: "E, string 5, fret 7" });

    fireEvent.keyDown(dot, { key: "a" });

    expect(screen.queryByText("E")).not.toBeInTheDocument();
  });

  it("clears the selection with reset", () => {
    const svg = setupExercise();
    press(svg, 5, 7);
    release(svg);

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(screen.queryByText("E")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("E minor 7 = E · G · B · D");
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
  });

  it("vibrates when a finger finds a new dot", () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });
    const svg = setupExercise();

    press(svg, 5, 7);

    expect(vibrate).toHaveBeenCalledWith(10);
    Reflect.deleteProperty(navigator, "vibrate");
  });
});
