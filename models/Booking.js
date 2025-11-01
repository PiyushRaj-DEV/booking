import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  userId: String,
  seats: [String],
  totalAmount: Number,
  status: { type: String, enum: ["PENDING", "CONFIRMED", "FAILED"], default: "PENDING" },
  createdAt: { type: Date, default: Date.now },
});

export const Booking = mongoose.model("Booking", bookingSchema);
