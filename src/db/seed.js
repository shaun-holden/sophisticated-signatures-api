require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const seed = async () => {
  const client = await pool.connect();
  try {
    // Create admin accounts
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'changeme123', 10);

    await client.query(
      `INSERT INTO admins (email, password_hash, name) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING`,
      ['ContactUs@sophisticatedsignatures.com', hash, 'Sophisticated Signatures']
    );

    // Set default availability: Mon-Fri 9 AM - 6 PM
    for (let day = 1; day <= 5; day++) {
      await client.query(
        `INSERT INTO availability (day_of_week, start_time, end_time, is_active) VALUES ($1, '09:00', '18:00', true) ON CONFLICT DO NOTHING`,
        [day]
      );
    }

    console.log('Seed completed — admin account and default schedule created');
  } catch (err) {
    console.error('Seed failed:', err);
  } finally {
    client.release();
    await pool.end();
  }
};

seed();
