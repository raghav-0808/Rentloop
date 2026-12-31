import test from "node:test";
import assert from "node:assert/strict";
import { getPagination, paginationMeta } from "../utils/pagination.js";

test("getPagination returns sensible defaults for missing or invalid values", () => {
  assert.deepEqual(getPagination(), { page: 1, limit: 20, skip: 0 });
  assert.deepEqual(getPagination({ page: "abc", limit: "-5" }), { page: 1, limit: 20, skip: 0 });
  assert.deepEqual(getPagination({ page: "0", limit: "0" }), { page: 1, limit: 20, skip: 0 });
  assert.deepEqual(getPagination({ page: "2abc", limit: "15px" }), { page: 1, limit: 20, skip: 0 });
});

test("getPagination computes skip and clamps limit to 100", () => {
  assert.deepEqual(getPagination({ page: "3", limit: "10" }), { page: 3, limit: 10, skip: 20 });
  assert.deepEqual(getPagination({ page: 2, limit: 250 }), { page: 2, limit: 100, skip: 100 });
});

test("paginationMeta calculates page counts safely", () => {
  assert.deepEqual(paginationMeta(1, 20, 0), { page: 1, limit: 20, total: 0, pages: 0 });
  assert.deepEqual(paginationMeta(1, 20, 21), { page: 1, limit: 20, total: 21, pages: 2 });
  assert.deepEqual(paginationMeta(2, 10, -3), { page: 2, limit: 10, total: 0, pages: 0 });
});
