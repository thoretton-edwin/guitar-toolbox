import { Box, Button, Chip, Container, Stack, Typography } from "@mui/material";
import { useMemo, useRef, useState } from "react";
import { dotsInWindow, FRET_COUNT, START_FRET, validateEm7 } from "../../lib/fretboard";
import type { Dot, Outcome } from "../../lib/fretboard";
import { Fretboard } from "../../components/fretboard";

const HINT = "E minor 7 = E · G · B · D";
const HIT_VIBRATION_MS = 10;

function tick() {
  navigator.vibrate?.(HIT_VIBRATION_MS);
}

function feedbackFor(outcome: Outcome | null): { message: string; color: string } {
  if (outcome === null) return { message: HINT, color: "text.secondary" };
  if (outcome.ok) return { message: "That's E minor 7.", color: "success.main" };
  return { message: outcome.message, color: "error.main" };
}

export function ChordExercise() {
  const dots = useMemo(() => dotsInWindow(START_FRET, FRET_COUNT), []);
  const [selected, setSelected] = useState<readonly Dot[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const selectedRef = useRef<readonly Dot[]>([]);
  const lastDotRef = useRef<string | undefined>(undefined);

  const commit = (next: readonly Dot[]) => {
    selectedRef.current = next;
    setSelected(next);
  };

  const addDot = (dot: Dot) => {
    if (lastDotRef.current === dot.id) return;
    lastDotRef.current = dot.id;

    const current = selectedRef.current;
    if (current.at(-2)?.id === dot.id) {
      commit(current.slice(0, -1));
      setOutcome(null);
      tick();
      return;
    }

    if (current.some((item) => item.id === dot.id)) return;
    commit([...current, dot]);
    setOutcome(null);
    tick();
  };

  const toggleDot = (dot: Dot) => {
    const exists = selectedRef.current.some((item) => item.id === dot.id);
    commit(
      exists
        ? selectedRef.current.filter((item) => item.id !== dot.id)
        : [...selectedRef.current, dot],
    );
    setOutcome(null);
  };

  const endDrag = () => {
    lastDotRef.current = undefined;
    setOutcome(validateEm7(selectedRef.current));
  };

  const reset = () => {
    lastDotRef.current = undefined;
    commit([]);
    setOutcome(null);
  };

  const feedback = feedbackFor(outcome);

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Stack spacing={2} sx={{ alignItems: "center" }}>
        <Stack spacing={0.5} sx={{ textAlign: "center" }}>
          <Typography component="h1" variant="h5">
            E minor 7 · position {START_FRET}
          </Typography>
          <Typography color="text.secondary" variant="body2">
            Drag from dot to dot to voice the chord. Drag back to undo. One note per string.
          </Typography>
        </Stack>

        <Box sx={{ width: "100%", maxWidth: 520 }}>
          <Fretboard
            dots={dots}
            selected={selected}
            correct={outcome?.ok === true}
            onDotEnter={addDot}
            onDotToggle={toggleDot}
            onDragEnd={endDrag}
          />
        </Box>

        <Typography role="status" aria-live="polite" sx={{ color: feedback.color, minHeight: 24 }}>
          {feedback.message}
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}
        >
          {selected.map((dot) => (
            <Chip key={dot.id} color="error" label={dot.name} size="small" />
          ))}
          <Button disabled={selected.length === 0} onClick={reset} size="small" variant="outlined">
            Reset
          </Button>
        </Stack>
      </Stack>
    </Container>
  );
}
