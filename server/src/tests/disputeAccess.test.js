import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/rentloop-test";
process.env.JWT_SECRET ||= "test-secret-that-is-at-least-thirty-two-characters";
process.env.CLIENT_URL ||= "http://localhost:5173";
process.env.NODE_ENV ||= "test";

const { isDisputeParticipant } = await import("../controllers/disputeController.js");

test("dispute access compares participant ObjectIds with the authenticated user ID", () => {
  const owner = new mongoose.Types.ObjectId();
  const renter = new mongoose.Types.ObjectId();
  const raiser = new mongoose.Types.ObjectId();
  const booking = { owner, renter };
  const dispute = { raisedBy: raiser };

  assert.equal(isDisputeParticipant(dispute, booking, owner.toString()), true);
  assert.equal(isDisputeParticipant(dispute, booking, renter.toString()), true);
  assert.equal(isDisputeParticipant(dispute, booking, raiser.toString()), true);
  assert.equal(isDisputeParticipant(dispute, booking, new mongoose.Types.ObjectId().toString()), false);
});

test("dispute access supports populated participant objects", () => {
  const owner = new mongoose.Types.ObjectId();
  const renter = new mongoose.Types.ObjectId();
  const raiser = new mongoose.Types.ObjectId();
  const booking = { owner: { _id: owner, name: "Owner" }, renter: { _id: renter, name: "Renter" } };
  const dispute = { raisedBy: { _id: raiser, name: "Raiser" } };

  assert.equal(isDisputeParticipant(dispute, booking, owner.toString()), true);
  assert.equal(isDisputeParticipant(dispute, booking, renter.toString()), true);
  assert.equal(isDisputeParticipant(dispute, booking, raiser.toString()), true);
  assert.equal(isDisputeParticipant(dispute, booking, "000000000000000000000000"), false);
});
