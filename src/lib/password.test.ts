import { expect, test } from "vitest";
import { passwordProblem } from "./password";

test("accepts 12 characters", () => {
  expect(passwordProblem("a".repeat(12), "a".repeat(12))).toBeNull();
});

test("refuses 11 characters", () => {
  expect(passwordProblem("a".repeat(11), "a".repeat(11))).toMatch(
    /at least 12 characters/,
  );
});

test("refuses more than 72 bytes, the most Supabase accepts", () => {
  expect(passwordProblem("a".repeat(72), "a".repeat(72))).toBeNull();
  expect(passwordProblem("あ".repeat(25), "あ".repeat(25))).toMatch(/too long/);
});

test("refuses two entries that differ", () => {
  expect(passwordProblem("a".repeat(12), "b".repeat(12))).toMatch(/match/);
});
