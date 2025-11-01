import express from "express";
import { connectDB } from "./db.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import { Seat } from "./models/Seat.js";

const app = express();
app.use(express.json());
app.use("/api", bookingRoutes);

await connectDB();

// Initialize seats (run once)
const seatCount = await Seat.countDocuments();
if (seatCount === 0) {
  const seats = Array.from({ length: 10 }, (_, i) => ({ seatNumber: `A${i + 1}` }));
  await Seat.insertMany(seats);
  console.log("🎟️ Seats initialized");
}

app.listen(3000, () => console.log("🚀 Server running on http://localhost:3000"));
