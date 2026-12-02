import { render, screen } from "@testing-library/react";
import { HomeRoute } from "./home-route";

describe("HomeRoute", () => {
  it("shows the chord exercise", () => {
    render(<HomeRoute />);

    expect(screen.getByRole("heading", { name: "E minor 7 · position 7" })).toBeInTheDocument();
  });
});
