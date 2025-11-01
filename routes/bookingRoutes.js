import express from "express";
import { Seat } from "../models/Seat.js";
import { Booking } from "../models/Booking.js";
import redis from "../redisClient.js";
import crypto from "crypto";

const router = express.Router();

// POST /lock-seats
router.post("/lock-seats", async (req, res) => {
  const { userId, seats } = req.body;
  const lockId = crypto.randomUUID();
  const ttl = 120000; // 2 min lock

  const pipeline = redis.multi();
  const conflicts = [];

  for (const seat of seats) {
    const key = `seat:${seat}:lock`;
    const locked = await redis.get(key);
    if (locked) {
      conflicts.push(seat);
      continue;
    }
    pipeline.set(key, JSON.stringify({ lockId, userId }), { PX: ttl, NX: true });
  }

  await pipeline.exec();

  if (conflicts.length > 0) {
    return res.status(409).json({ success: false, conflicts });
  }

  await Seat.updateMany({ seatNumber: { $in: seats }, status: "AVAILABLE" }, { status: "LOCKED", lockId });
  res.json({ success: true, lockId, expiresIn: ttl / 1000 });
});

// POST /confirm-booking
router.post("/confirm-booking", async (req, res) => {
  const { userId, lockId, seats } = req.body;

  // Verify Redis locks
  for (const seat of seats) {
    const key = `seat:${seat}:lock`;
    const lockData = await redis.get(key);
    if (!lockData) {
      return res.status(400).json({ success: false, message: `Lock expired for seat ${seat}` });
    }
    const parsed = JSON.parse(lockData);
    if (parsed.lockId !== lockId) {
      return res.status(400).json({ success: false, message: `Invalid lock for seat ${seat}` });
    }
  }

  // Transaction-like behavior (simplified)
  const lockedSeats = await Seat.find({ seatNumber: { $in: seats }, lockId, status: "LOCKED" });
  if (lockedSeats.length !== seats.length) {
    return res.status(400).json({ success: false, message: "Seat mismatch or already sold" });
  }

  await Seat.updateMany({ seatNumber: { $in: seats }, lockId }, { status: "SOLD", lockId: null });

  const booking = await Booking.create({
    userId,
    seats,
    totalAmount: seats.length * 200,
    status: "CONFIRMED",
  });

  // Clean Redis locks
  for (const seat of seats) {
    await redis.del(`seat:${seat}:lock`);
  }

  res.json({ success: true, booking });
});

// GET /seats
router.get("/seats", async (req, res) => {
  const allSeats = await Seat.find();
  res.json(allSeats);
});

export default router;
