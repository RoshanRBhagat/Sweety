
require("dotenv").config();

const bcrypt = require("bcrypt");
const pool = require("./config/db");

async function seedDatabase() {
  try {
    console.log("Starting Sweety database seeding...");

    // Create a hashed password for the demo account.
    const passwordHash = await bcrypt.hash("SweetyDemo123", 12);

    // Create or update the demo user.
    const userResult = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [
        "Sweety Demo User",
        "demo@sweety.com",
        passwordHash
      ]
    );

    const userId = userResult.rows[0].id;

    // Sample readings for the previous two days and today.
    const sampleReadings = [
      [2, "morning", 110],
      [2, "after_breakfast", 145],
      [2, "after_lunch", 160],
      [2, "after_dinner", 130],

      [1, "morning", 115],
      [1, "after_breakfast", 150],
      [1, "after_lunch", 170],
      [1, "after_dinner", 135],

      [0, "morning", 120],
      [0, "after_breakfast", 155]
    ];

    for (const [daysAgo, slot, value] of sampleReadings) {
      await pool.query(
        `INSERT INTO readings
          (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, CURRENT_DATE - $2::int, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot)
         DO UPDATE SET
           glucose_value = EXCLUDED.glucose_value,
           updated_at = CURRENT_TIMESTAMP`,
        [userId, daysAgo, slot, value]
      );
    }

    console.log("--------------------------------");
    console.log("Sweety seed completed!");
    console.log("Demo email: demo@sweety.com");
    console.log("Demo password: SweetyDemo123");
    console.log("Sample readings inserted: 10");
    console.log("--------------------------------");

  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;

  } finally {
    await pool.end();
  }
}

seedDatabase();
