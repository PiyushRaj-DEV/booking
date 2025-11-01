import mongoose from "mongoose";

const seatSchema = new mongoose.Schema({
  seatNumber: String,
  status: { type: String, enum: ["AVAILABLE", "LOCKED", "SOLD"], default: "AVAILABLE" },
  lockId: { type: String, default: null },
});

export const Seat = mongoose.model("Seat", seatSchema);
