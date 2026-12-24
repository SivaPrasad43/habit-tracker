import { expect, it } from "vitest";

import { initials } from "./initials";

it.each([
  ["Maya Lin", "ML"],
  ["Maya Rose Lin", "ML"],
  ["  maya  ", "M"],
  ["élodie", "É"],
  ["🌱 Garden", "🌱G"],
  ["", ""],
])("turns %j into %j", (name, expected) => {
  expect(initials(name)).toBe(expected);
});
