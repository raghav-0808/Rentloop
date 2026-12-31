import test from "node:test";
import assert from "node:assert/strict";
import multer from "multer";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/rentloop-test";
process.env.JWT_SECRET ||= "test-secret-that-is-at-least-thirty-two-characters";
process.env.CLIENT_URL ||= "http://localhost:5173";
process.env.NODE_ENV ||= "test";

const { errorHandler } = await import("../middleware/errorHandler.js");

test("file size limit errors return 413 instead of an internal server error", () => {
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

  errorHandler(new multer.MulterError("LIMIT_FILE_SIZE"), {}, response, () => {});

  assert.equal(statusCode, 413);
  assert.equal(responseBody.success, false);
});
