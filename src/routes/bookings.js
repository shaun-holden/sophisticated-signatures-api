const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const send = require('../emails/send');
const templates = require('../emails/templates');
const { SquareClient, SquareEnvironment } = require('square');

const squareClient = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN,
  environment: process.env.SQUARE_ENVIRONMENT === 'production' ? SquareEnvironment.Production : SquareEnvironment.Sandbox
});

// POST create a new booking with payment
router.post('/', async (req, res) => {
  const { first_name, last_name, email, phone, service, location_type, client_address, appointment_date, appointment_time, notes, amount, addons, source_id } = req.body;

  if (!first_name || !last_name || !email || !service || !location_type || !appointment_date || !appointment_time) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (location_type === 'mobile' && !client_address) {
    return res.status(400).json({ error: 'Address is required for mobile appointments' });
  }

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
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

    // Process Square payment
    let paymentId = null;
    if (source_id && process.env.SQUARE_ACCESS_TOKEN) {
      const response = await squareClient.payments.create({
        sourceId: source_id,
        idempotencyKey: `booking-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        amountMoney: {
          amount: BigInt(amount * 100),
          currency: 'USD'
        },
        locationId: process.env.SQUARE_LOCATION_ID,
        buyerEmailAddress: email,
        note: `Sophisticated Signatures — ${service}${addons?.length ? ' + ' + addons.join(', ') : ''}`
      });
      paymentId = response.payment.id;
    }

    const addonsList = addons?.length ? addons.join(', ') : null;
    const fullNotes = [notes, addonsList ? `Add-ons: ${addonsList}` : null].filter(Boolean).join('\n');

    const result = await pool.query(
      `INSERT INTO bookings (first_name, last_name, email, phone, service, location_type, client_address, appointment_date, appointment_time, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [first_name, last_name, email, phone, service, location_type, client_address, appointment_date, appointment_time, fullNotes]
    );

    const booking = result.rows[0];
    booking.amount = amount;
    booking.payment_id = paymentId;

    // Send confirmation emails
    await Promise.all([
      send(email, templates.confirmation(booking)),
      send(process.env.OWNER_EMAIL, templates.ownerNotification(booking))
    ]);

    res.status(201).json({ booking: { id: booking.id, status: booking.status, payment_id: paymentId } });
  } catch (err) {
    console.error('Booking error:', err);
    if (err.errors) {
      return res.status(400).json({ error: err.errors[0]?.detail || 'Payment failed' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
