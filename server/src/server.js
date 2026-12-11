
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const authRoutes = require("./routes/authRoutes");

const app = express();
const readingRoutes = require("./routes/readingRoutes");
const reportRoutes = require("./routes/reportRoutes");

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "10kb" }));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Sweety API is running successfully!"
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/readings", readingRoutes);

// Authentication routes
app.use("/api/auth", authRoutes);

// Glucose reading routes
app.use("/api/readings", readingRoutes);

// Reports routes
app.use("/api/reports", reportRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Sweety server running on http://localhost:${PORT}`);
});
