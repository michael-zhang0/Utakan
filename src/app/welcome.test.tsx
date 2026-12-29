import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Welcome } from "./welcome";

test("shows the Utakan name as the page heading", () => {
  render(<Welcome signOut={async () => {}} />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Utakan" }),
  ).toBeInTheDocument();
});

test("marks Japanese text as Japanese, so browsers pick Japanese letter shapes", () => {
  render(<Welcome signOut={async () => {}} />);

  expect(screen.getByText("歌で漢字を覚える")).toHaveAttribute("lang", "ja");
});
