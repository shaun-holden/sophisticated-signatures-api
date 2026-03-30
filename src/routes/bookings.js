const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const send = require('../emails/send');
const templates = require('../emails/templates');

// POST create a new booking
router.post('/', async (req, res) => {
  const { first_name, last_name, email, phone, service, location_type, client_address, appointment_date, appointment_time, notes } = req.body;

  if (!first_name || !last_name || !email || !service || !location_type || !appointment_date || !appointment_time) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (location_type === 'mobile' && !client_address) {
    return res.status(400).json({ error: 'Address is required for mobile appointments' });
  }

  try {
    // Check slot is still available
    const existing = await pool.query(
      "SELECT id FROM bookings WHERE appointment_date = $1 AND appointment_time = $2 AND status = 'confirmed'",
      [appointment_date, appointment_time]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'This time slot is no longer available' });
    }

    const result = await pool.query(
      `INSERT INTO bookings (first_name, last_name, email, phone, service, location_type, client_address, appointment_date, appointment_time, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [first_name, last_name, email, phone, service, location_type, client_address, appointment_date, appointment_time, notes]
    );

    const booking = result.rows[0];

    // Send confirmation emails
    await Promise.all([
      send(email, templates.confirmation(booking)),
      send(process.env.OWNER_EMAIL, templates.ownerNotification(booking))
    ]);

    res.status(201).json({ booking: { id: booking.id, status: booking.status } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
