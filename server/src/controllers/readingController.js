
const pool = require("../config/db");

const VALID_SLOTS = {
  morning: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

// Get today's date in the Indian timezone.
function getTodayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

// Validate YYYY-MM-DD and ensure it is a real calendar date.
function isValidDate(date) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

// Common validation for adding and updating readings.
function validateReading({ reading_date, time_slot, glucose_value }) {
  if (!reading_date) {
    return "Please select a reading date.";
  }

  if (!isValidDate(reading_date)) {
    return "Please enter a valid date in YYYY-MM-DD format.";
  }

  if (reading_date > getTodayInIndia()) {
    return "Date cannot be in the future.";
  }

  if (!time_slot || !Object.hasOwn(VALID_SLOTS, time_slot)) {
    return "Please select a valid time slot.";
  }

  if (
    glucose_value === undefined ||
    glucose_value === null ||
    glucose_value === ""
  ) {
    return "Please enter a glucose value.";
  }

  if (
    !Number.isInteger(glucose_value) ||
    glucose_value < 40 ||
    glucose_value > 600
  ) {
    return "Value must be between 40 and 600 mg/dl.";
  }

  return null;
}

// Handle duplicate time-slot errors from PostgreSQL.
function handleDatabaseError(error, res, time_slot) {
  if (error.code === "23505") {
    const slotName = VALID_SLOTS[time_slot] || "this slot";

    return res.status(409).json({
      success: false,
      message: `You already have a ${slotName} reading for this date.`,
    });
  }

  console.error("Reading database error:", error.message);

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing your reading.",
  });
}

// ADD A READING
const addReading = async (req, res) => {
  try {
    const { reading_date, time_slot, glucose_value } = req.body || {};

    const validationError = validateReading({
      reading_date,
      time_slot,
      glucose_value,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const result = await pool.query(
      `INSERT INTO readings
        (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, reading_date, time_slot, glucose_value]
    );

    return res.status(201).json({
      success: true,
      message: "Glucose reading added successfully.",
      reading: result.rows[0],
    });
  } catch (error) {
    return handleDatabaseError(error, res, req.body?.time_slot);
  }
};

// VIEW READINGS
const getReadings = async (req, res) => {
  try {
    const { date } = req.query;

    if (date && !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date in YYYY-MM-DD format.",
      });
    }

    if (date && date > getTodayInIndia()) {
      return res.status(400).json({
        success: false,
        message: "Date cannot be in the future.",
      });
    }

    let query = `
      SELECT id, reading_date, time_slot, glucose_value,
             created_at, updated_at
      FROM readings
      WHERE user_id = $1
    `;

    const values = [req.user.id];

    if (date) {
      query += " AND reading_date = $2";
      values.push(date);
    }

    query += `
      ORDER BY reading_date DESC,
      CASE time_slot
        WHEN 'morning' THEN 1
        WHEN 'after_breakfast' THEN 2
        WHEN 'after_lunch' THEN 3
        WHEN 'after_dinner' THEN 4
      END
    `;

    const result = await pool.query(query, values);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      readings: result.rows,
    });
  } catch (error) {
    console.error("Get readings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve readings.",
    });
  }
};

// VALIDATE READING ID
function isValidId(id) {
  return /^[1-9]\d*$/.test(id);
}

// EDIT A READING
const updateReading = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reading ID.",
      });
    }

    const { reading_date, time_slot, glucose_value } = req.body || {};

    const validationError = validateReading({
      reading_date,
      time_slot,
      glucose_value,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1,
           time_slot = $2,
           glucose_value = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [reading_date, time_slot, glucose_value, id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reading not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reading updated successfully.",
      reading: result.rows[0],
    });
  } catch (error) {
    return handleDatabaseError(error, res, req.body?.time_slot);
  }
};

// DELETE A READING
const deleteReading = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reading ID.",
      });
    }

    const result = await pool.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reading not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reading deleted successfully.",
    });
  } catch (error) {
    console.error("Delete reading error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete reading.",
    });
  }
};

module.exports = {
  addReading,
  getReadings,
  updateReading,
  deleteReading,
};
