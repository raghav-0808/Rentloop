import test from "node:test";
import assert from "node:assert/strict";
import { escapeRegex } from "../utils/regex.js";

test("escapeRegex escapes regex metacharacters safely", () => {
  assert.equal(escapeRegex("camera (pro) + lens?"), "camera \\(pro\\) \\+ lens\\?");
  assert.equal(escapeRegex("a.b*c^d$e[f]{g}|h\\i"), "a\\.b\\*c\\^d\\$e\\[f\\]\\{g\\}\\|h\\\\i");
  assert.equal(escapeRegex("Bengaluru"), "Bengaluru");
  assert.equal(new RegExp(escapeRegex("A+B (2026)"), "i").test("Item a+b (2026)!"), true);
});
