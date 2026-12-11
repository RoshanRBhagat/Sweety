
const pool = require("../config/db");

// Current date in Indian Standard Time.
function getTodayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

// Validate date format and actual calendar date.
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

// Format JavaScript UTC date as YYYY-MM-DD.
function formatDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Calculate report date ranges.
function getDateRange(type, selectedDate) {
  const [year, month] = selectedDate.split("-").map(Number);

  if (type === "daily") {
    return {
      startDate: selectedDate,
      endDate: selectedDate,
    };
  }

  if (type === "month-to-date") {
    return {
      startDate: `${year}-${String(month).padStart(2, "0")}-01`,
      endDate: selectedDate,
    };
  }

  if (type === "monthly") {
    const previousMonthStart = new Date(
      Date.UTC(year, month - 2, 1)
    );

    const previousMonthEnd = new Date(
      Date.UTC(year, month - 1, 0)
    );

    return {
      startDate: formatDate(previousMonthStart),
      endDate: formatDate(previousMonthEnd),
    };
  }

  throw new Error("Invalid report type");
}

// Common report controller.
async function generateReport(req, res, type) {
  try {
    const selectedDate = req.query.date || getTodayInIndia();

    if (!isValidDate(selectedDate)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date in YYYY-MM-DD format.",
      });
    }

    if (selectedDate > getTodayInIndia()) {
      return res.status(400).json({
        success: false,
        message: "Date cannot be in the future.",
      });
    }

    const { startDate, endDate } = getDateRange(
      type,
      selectedDate
    );

    // Calculate report statistics.
    const summaryResult = await pool.query(
      `SELECT
          COUNT(*)::int AS count,
          MAX(glucose_value)::int AS highest,
          MIN(glucose_value)::int AS lowest,
          ROUND(AVG(glucose_value)::numeric, 1) AS average
       FROM readings
       WHERE user_id = $1
         AND reading_date BETWEEN $2::date AND $3::date`,
      [req.user.id, startDate, endDate]
    );

    const row = summaryResult.rows[0];

    const summary = {
      highest: row.highest,
      lowest: row.lowest,
      average: row.average === null
        ? null
        : Number(row.average),
      count: row.count,
    };

    const response = {
      success: true,
      report: type,
      dateRange: {
        startDate,
        endDate,
      },
      summary,
      empty: summary.count === 0,
    };

    // The daily report must also list individual readings.
    if (type === "daily") {
      const readingsResult = await pool.query(
        `SELECT
            id,
            reading_date::text AS reading_date,
            time_slot,
            glucose_value,
            created_at,
            updated_at
         FROM readings
         WHERE user_id = $1
           AND reading_date = $2::date
         ORDER BY
           CASE time_slot
             WHEN 'morning' THEN 1
             WHEN 'after_breakfast' THEN 2
             WHEN 'after_lunch' THEN 3
             WHEN 'after_dinner' THEN 4
           END`,
        [req.user.id, selectedDate]
      );

      response.readings = readingsResult.rows;
    }

    response.message = response.empty
      ? "No glucose readings found for this report period."
      : "Report generated successfully.";

    return res.status(200).json(response);

  } catch (error) {
    console.error("Report generation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate report.",
    });
  }
}

// Daily report
const getDailyReport = (req, res) =>
  generateReport(req, res, "daily");

// Month-to-date report
const getMonthToDateReport = (req, res) =>
  generateReport(req, res, "month-to-date");

// Previous monthly report
const getMonthlyReport = (req, res) =>
  generateReport(req, res, "monthly");

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
};
