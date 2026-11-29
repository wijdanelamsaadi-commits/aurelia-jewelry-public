import assert from "node:assert/strict";
import { test } from "node:test";
import { safeJsonParse } from "../lib/safe-json.ts";

test("reads valid JSON and falls back for missing data", () => {
  assert.deepEqual(safeJsonParse('{"quantity":2}', {}), { quantity: 2 });
  assert.deepEqual(safeJsonParse(null, []), []);
});

test("a malformed value leaves cart and checkout storage alone", () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let deleted = false;
  Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true, value: { removeItem: () => { deleted = true; } },
  });
  try {
    assert.deepEqual(safeJsonParse("{", []), []);
    assert.equal(deleted, false);
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else delete globalThis.window;
    if (previousStorage) Object.defineProperty(globalThis, "localStorage", previousStorage);
    else delete globalThis.localStorage;
  }
});
