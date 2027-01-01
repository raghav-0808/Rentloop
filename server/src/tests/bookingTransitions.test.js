import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/rentloop-test";
process.env.JWT_SECRET ||= "test-secret-that-is-at-least-thirty-two-characters";
process.env.CLIENT_URL ||= "http://localhost:5173";
process.env.NODE_ENV ||= "test";

const { getAllowedBookingTransitions, getAllowedReturnTransitions, isBookingParticipant } = await import("../services/bookingService.js");

test("isBookingParticipant matches raw and populated ObjectIds", () => {
  const owner = new mongoose.Types.ObjectId();
  const renter = new mongoose.Types.ObjectId();
  const stranger = new mongoose.Types.ObjectId();

  assert.equal(isBookingParticipant({ owner, renter }, owner.toString()), true);
  assert.equal(isBookingParticipant({ owner: { _id: owner }, renter }, owner.toString()), true);
  assert.equal(isBookingParticipant({ owner, renter: { _id: renter } }, renter.toString()), true);
  assert.equal(isBookingParticipant({ owner, renter }, stranger.toString()), false);
});

test("getAllowedBookingTransitions enforces role-based lifecycle rules", () => {
  const owner = new mongoose.Types.ObjectId().toString();
  const renter = new mongoose.Types.ObjectId().toString();
  const stranger = new mongoose.Types.ObjectId().toString();

  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "pending" }, owner), ["confirmed", "rejected"]);
  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "pending" }, renter), ["cancelled"]);
  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "confirmed" }, owner), ["active"]);
  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "confirmed" }, renter), ["cancelled"]);
  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "active" }, owner), []);
  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "active" }, renter), []);
  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "completed" }, owner), []);
  assert.deepEqual(getAllowedBookingTransitions({ owner, renter, bookingStatus: "pending" }, stranger), []);
});

test("return transitions require the correct participant and state", () => {
  const owner = new mongoose.Types.ObjectId().toString();
  const renter = new mongoose.Types.ObjectId().toString();
  const stranger = new mongoose.Types.ObjectId().toString();

  assert.deepEqual(getAllowedReturnTransitions({
    owner, renter, bookingStatus: "active", returnStatus: "not_started",
  }, renter), ["return_requested"]);
  assert.deepEqual(getAllowedReturnTransitions({
    owner, renter, bookingStatus: "active", returnStatus: "not_started",
  }, owner), []);
  assert.deepEqual(getAllowedReturnTransitions({
    owner, renter, bookingStatus: "active", returnStatus: "return_requested",
  }, owner), ["returned"]);
  assert.deepEqual(getAllowedReturnTransitions({
    owner, renter, bookingStatus: "active", returnStatus: "return_requested",
  }, renter), []);
  assert.deepEqual(getAllowedReturnTransitions({
    owner, renter, bookingStatus: "completed", returnStatus: "returned",
  }, owner), []);
  assert.deepEqual(getAllowedReturnTransitions({
    owner, renter, bookingStatus: "active", returnStatus: "not_started",
  }, stranger), []);
});
