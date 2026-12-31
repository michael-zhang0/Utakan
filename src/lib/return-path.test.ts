import { expect, test } from "vitest";
import { returnPath } from "./return-path";

test.each([
  ["/songs", "/songs"],
  ["/songs?sort=new", "/songs?sort=new"],
  ["/", "/"],
])("keeps %s, an address inside Utakan", (given, expected) => {
  expect(returnPath(given)).toBe(expected);
});

test.each([
  "https://example.com/",
  "//example.com",
  "/\\example.com",
  "/\t/example.com",
  "javascript:alert(1)",
  "songs",
  "",
  undefined,
  null,
])("sends %j to the first page", (given) => {
  expect(returnPath(given)).toBe("/");
});
