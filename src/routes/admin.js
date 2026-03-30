const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const send = require('../emails/send');
const templates = require('../emails/templates');

// POST login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query('SELECT * FROM admins WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const admin = result.rows[0];
    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: admin.id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, name: admin.name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET all bookings
router.get('/bookings', auth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM bookings ORDER BY appointment_date ASC, appointment_time ASC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT cancel a booking
router.put('/bookings/:id/cancel', auth, async (req, res) => {
  try {
    const result = await pool.query(
      "UPDATE bookings SET status = 'cancelled', updated_at = NOW() WHERE id = $1 RETURNING *",
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Booking not found' });

    const booking = result.rows[0];
    await send(booking.email, templates.cancellation(booking));
    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT reschedule a booking
router.put('/bookings/:id/reschedule', auth, async (req, res) => {
  const { appointment_date, appointment_time } = req.body;
  if (!appointment_date || !appointment_time) {
    return res.status(400).json({ error: 'New date and time are required' });
  }

  try {
    // Get old booking info
    const old = await pool.query('SELECT * FROM bookings WHERE id = $1', [req.params.id]);
    if (old.rows.length === 0) return res.status(404).json({ error: 'Booking not found' });

    const oldBooking = old.rows[0];
    const oldDate = oldBooking.appointment_date;
    const oldTime = oldBooking.appointment_time;

    const result = await pool.query(
      "UPDATE bookings SET appointment_date = $1, appointment_time = $2, status = 'confirmed', updated_at = NOW() WHERE id = $3 RETURNING *",
      [appointment_date, appointment_time, req.params.id]
    );

    const booking = result.rows[0];
    await send(booking.email, templates.reschedule(booking, oldDate, oldTime));
    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET availability schedule
router.get('/availability', auth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM availability ORDER BY day_of_week, start_time');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT update availability for a day
router.put('/availability', auth, async (req, res) => {
  const { day_of_week, start_time, end_time, is_active } = req.body;
  try {
    // Upsert: delete existing and insert new
    await pool.query('DELETE FROM availability WHERE day_of_week = $1', [day_of_week]);
    if (is_active) {
      await pool.query(
        'INSERT INTO availability (day_of_week, start_time, end_time, is_active) VALUES ($1, $2, $3, true)',
        [day_of_week, start_time, end_time]
      );
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST block a date
router.post('/blocked-dates', auth, async (req, res) => {
  const { blocked_date, reason } = req.body;
  try {
    await pool.query(
      'INSERT INTO blocked_dates (blocked_date, reason) VALUES ($1, $2)',
      [blocked_date, reason]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE unblock a date
router.delete('/blocked-dates/:id', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM blocked_dates WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET blocked dates
router.get('/blocked-dates', auth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM blocked_dates ORDER BY blocked_date');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
