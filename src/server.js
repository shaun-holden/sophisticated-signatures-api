require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const pool = require('./db/pool');
const send = require('./emails/send');
const templates = require('./emails/templates');

const app = express();

const normalizeOrigin = (o) => o && o.trim().replace(/\/+$/, '');
const ALLOWED_ORIGINS = [
  'https://sophisticatedsignatures.com',
  'https://www.sophisticatedsignatures.com',
  'https://shaun-holden.github.io',
  process.env.FRONTEND_URL,
].map(normalizeOrigin).filter(Boolean);

app.use(cors({
  origin(origin, cb) {
    // allow non-browser requests (curl, server-to-server) that send no Origin
    if (!origin) return cb(null, true);
    return cb(null, ALLOWED_ORIGINS.includes(normalizeOrigin(origin)));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/availability', require('./routes/availability'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/admin', require('./routes/admin'));

// Admin dashboard (served after API routes)
app.use('/dashboard', express.static('admin'));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// 24-hour reminder cron — runs every day at 9 AM EST
cron.schedule('0 9 * * *', async () => {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];

    const result = await pool.query(
      "SELECT * FROM bookings WHERE appointment_date = $1 AND status = 'confirmed'",
      [dateStr]
    );

    for (const booking of result.rows) {
      await send(booking.email, templates.reminder(booking));
    }

    if (result.rows.length > 0) {
      console.log(`Sent ${result.rows.length} reminder(s) for ${dateStr}`);
    }
  } catch (err) {
    console.error('Reminder cron error:', err);
  }
}, { timezone: 'America/New_York' });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
