const express = require('express');
const router = express.Router();
const pool = require('../db/pool');

// GET available time slots for a given date
router.get('/slots', async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'date is required' });

  const d = new Date(date + 'T00:00:00');
  const dayOfWeek = d.getDay();

  try {
    // Check if the date is blocked
    const blocked = await pool.query(
      'SELECT id FROM blocked_dates WHERE blocked_date = $1', [date]
    );
    if (blocked.rows.length > 0) return res.json({ slots: [] });

    // Get schedule for this day of week
    const schedule = await pool.query(
      'SELECT start_time, end_time FROM availability WHERE day_of_week = $1 AND is_active = true',
      [dayOfWeek]
    );
    if (schedule.rows.length === 0) return res.json({ slots: [] });

    // Get existing bookings for this date
    const bookings = await pool.query(
      "SELECT appointment_time FROM bookings WHERE appointment_date = $1 AND status = 'confirmed'",
      [date]
    );
    const bookedTimes = new Set(bookings.rows.map(b => b.appointment_time.slice(0, 5)));

    // Generate 1-hour slots
    const slots = [];
    for (const row of schedule.rows) {
      const [startH, startM] = row.start_time.split(':').map(Number);
      const [endH, endM] = row.end_time.split(':').map(Number);
      let current = startH * 60 + startM;
      const end = endH * 60 + endM;

      while (current + 60 <= end) {
        const h = Math.floor(current / 60).toString().padStart(2, '0');
        const m = (current % 60).toString().padStart(2, '0');
        const timeStr = `${h}:${m}`;
        if (!bookedTimes.has(timeStr)) {
          slots.push(timeStr);
        }
        current += 60;
      }
    }

    res.json({ slots });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
