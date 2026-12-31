import test from "node:test";
import assert from "node:assert/strict";
import multer from "multer";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/rentloop-test";
process.env.JWT_SECRET ||= "test-secret-that-is-at-least-thirty-two-characters";
process.env.CLIENT_URL ||= "http://localhost:5173";
process.env.NODE_ENV ||= "test";

const { errorHandler } = await import("../middleware/errorHandler.js");

function invokeErrorHandler(error) {
  let statusCode;
  let responseBody;
  const response = {
    headersSent: false,
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };
  errorHandler(error, {}, response, () => {});
  return { statusCode, responseBody };
}

test("file size limit errors return 413 instead of an internal server error", () => {
  const { statusCode, responseBody } = invokeErrorHandler(new multer.MulterError("LIMIT_FILE_SIZE"));
  assert.equal(statusCode, 413);
  assert.equal(responseBody.success, false);
});

test("other multer errors return 400", () => {
  const { statusCode } = invokeErrorHandler(new multer.MulterError("LIMIT_FILE_COUNT"));
  assert.equal(statusCode, 400);
});

test("duplicate key errors return 409", () => {
  const { statusCode, responseBody } = invokeErrorHandler({ code: 11000, message: "dup" });
  assert.equal(statusCode, 409);
  assert.match(responseBody.message, /already exists/i);
});

test("cast errors return 400 with clean message", () => {
  const { statusCode, responseBody } = invokeErrorHandler({ name: "CastError", message: "bad id" });
  assert.equal(statusCode, 400);
  assert.match(responseBody.message, /invalid/i);
});

test("mongoose validation errors return 400 with field details", () => {
  const { statusCode, responseBody } = invokeErrorHandler({
    name: "ValidationError",
    message: "Validation failed",
    errors: {
      title: { path: "title", message: "Title is required" },
    },
  });
  assert.equal(statusCode, 400);
  assert.deepEqual(responseBody.errors, [{ field: "title", message: "Title is required" }]);
});

test("malformed JSON body errors return 400", () => {
  const { statusCode, responseBody } = invokeErrorHandler({
    status: 400,
    type: "entity.parse.failed",
    message: "Unexpected token",
  });
  assert.equal(statusCode, 400);
  assert.match(responseBody.message, /invalid json/i);
});

test("JWT errors return 401", () => {
  for (const name of ["JsonWebTokenError", "TokenExpiredError"]) {
    const { statusCode, responseBody } = invokeErrorHandler({ name, message: "jwt fail" });
    assert.equal(statusCode, 401);
    assert.equal(responseBody.success, false);
  }
});
