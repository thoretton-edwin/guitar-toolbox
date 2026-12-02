import { styled } from "@mui/material/styles";
import { useTheme } from "@mui/material/styles";
import { useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  BOARD,
  DOT_RADIUS,
  FRET_COUNT,
  HIT_RADIUS,
  START_FRET,
  STRING_COUNT,
  VIEW,
  nearestDot,
  stringStrokeWidth,
  stringY,
  wireX,
} from "../lib/fretboard";
import type { Dot } from "../lib/fretboard";

const BOARD_FILL = "#fbf8f2";
const WIRE_OPACITY = 0.35;

const Svg = styled("svg")({
  display: "block",
  width: "100%",
  height: "auto",
  touchAction: "none",
  userSelect: "none",
  WebkitUserSelect: "none",
});

const Board = styled("rect")({
  transition: "stroke 160ms ease",
});

const Wire = styled("line")({
  strokeWidth: 1.5,
});

const Connector = styled("polyline")({
  fill: "none",
  strokeWidth: 2.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
});

const DotCircle = styled("circle")<{ $selected: boolean }>(({ theme, $selected }) => ({
  fill: $selected ? theme.palette.error.main : BOARD_FILL,
  stroke: $selected ? theme.palette.error.main : theme.palette.grey[400],
  strokeWidth: 1.5,
  cursor: "pointer",
  transformBox: "fill-box",
  transformOrigin: "center",
  transform: $selected ? "scale(1.3)" : "scale(1)",
  transition:
    "transform 140ms cubic-bezier(0.34, 1.56, 0.64, 1), fill 120ms ease, stroke 120ms ease",
  "&:focus-visible": {
    outline: "none",
    stroke: theme.palette.primary.main,
    strokeWidth: 2.5,
  },
}));

function dotAt(event: PointerEvent<SVGSVGElement>, dots: readonly Dot[]): Dot | undefined {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  return nearestDot(dots, x, y, HIT_RADIUS);
}

interface FretboardProps {
  dots: readonly Dot[];
  selected: readonly Dot[];
  correct: boolean;
  onDotEnter: (dot: Dot) => void;
  onDotToggle: (dot: Dot) => void;
  onDragEnd: () => void;
}

export function Fretboard({
  dots,
  selected,
  correct,
  onDotEnter,
  onDotToggle,
  onDragEnd,
}: Readonly<FretboardProps>) {
  const theme = useTheme();
  const pressed = useRef(false);
  const selectedIds = new Set(selected.map((dot) => dot.id));
  const outline = correct ? theme.palette.success.main : theme.palette.grey[900];

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const dot = dotAt(event, dots);
    if (!dot) return;
    event.preventDefault();
    pressed.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    onDotEnter(dot);
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!pressed.current) return;
    const dot = dotAt(event, dots);
    if (dot) onDotEnter(dot);
  };

  const handlePointerEnd = () => {
    if (!pressed.current) return;
    pressed.current = false;
    onDragEnd();
  };

  const handleKeyDown = (event: KeyboardEvent<SVGCircleElement>, dot: Dot) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onDotToggle(dot);
  };

  return (
    <Svg
      viewBox={`0 0 ${String(VIEW.width)} ${String(VIEW.height)}`}
      role="group"
      aria-label={`Guitar fretboard, frets ${String(START_FRET)} to ${String(START_FRET + FRET_COUNT - 1)}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <title>{`Frets ${String(START_FRET)} to ${String(START_FRET + FRET_COUNT - 1)}`}</title>
      <Board
        x={BOARD.left}
        y={BOARD.top}
        width={BOARD.width}
        height={BOARD.height}
        rx={BOARD.radius}
        fill={BOARD_FILL}
        stroke={outline}
        strokeWidth={2}
      />
      {Array.from({ length: FRET_COUNT - 1 }, (_, index) => {
        const x = wireX(START_FRET + index + 1, START_FRET, FRET_COUNT);
        return (
          <Wire
            key={x}
            x1={x}
            x2={x}
            y1={BOARD.top}
            y2={BOARD.top + BOARD.height}
            stroke={theme.palette.grey[600]}
            strokeOpacity={WIRE_OPACITY}
          />
        );
      })}
      {Array.from({ length: STRING_COUNT }, (_, index) => {
        const string = index + 1;
        const y = stringY(string);
        return (
          <line
            key={string}
            x1={BOARD.left}
            x2={BOARD.left + BOARD.width}
            y1={y}
            y2={y}
            stroke={theme.palette.grey[800]}
            strokeWidth={stringStrokeWidth(string)}
            strokeLinecap="round"
            strokeOpacity={0.88}
          />
        );
      })}
      {selected.length > 1 ? (
        <Connector
          points={selected.map((dot) => `${String(dot.x)},${String(dot.y)}`).join(" ")}
          stroke={correct ? theme.palette.success.main : theme.palette.error.main}
        />
      ) : null}
      {dots.map((dot) => (
        <DotCircle
          key={dot.id}
          $selected={selectedIds.has(dot.id)}
          cx={dot.x}
          cy={dot.y}
          r={DOT_RADIUS}
          role="button"
          tabIndex={0}
          aria-label={`${dot.name}, string ${String(dot.string)}, fret ${String(dot.fret)}`}
          aria-pressed={selectedIds.has(dot.id)}
          onKeyDown={(event) => {
            handleKeyDown(event, dot);
          }}
        />
      ))}
      <text
        x={BOARD.left + 1}
        y={178}
        fontSize={12}
        fontFamily="inherit"
        fill={theme.palette.grey[600]}
      >
        {`${String(START_FRET)}fr`}
      </text>
    </Svg>
  );
}
