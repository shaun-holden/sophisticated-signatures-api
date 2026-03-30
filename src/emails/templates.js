const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
};

const formatTime = (time) => {
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
};

const locationLabel = (type) => {
  switch (type) {
    case 'mobile': return 'Mobile — We Come to You';
    case 'office': return 'In-Office — 301 W Bay St, Suite 14167, Jacksonville, FL';
    case 'remote': return 'Remote Online Notarization (RON)';
    default: return type;
  }
};

const header = `
  <div style="background:#0F3525;padding:32px 24px;text-align:center;">
    <h1 style="font-family:Georgia,serif;font-size:22px;font-weight:400;color:#fff;letter-spacing:0.05em;margin:0;">Sophisticated Signatures</h1>
    <p style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C9A098;margin:8px 0 0;">Premier Notary & Loan Signing Services</p>
  </div>
`;

const footer = `
  <div style="background:#1A2420;padding:24px;text-align:center;">
    <p style="font-size:12px;color:rgba(255,255,255,0.4);margin:0;">Sophisticated Signatures</p>
    <p style="font-size:11px;color:rgba(255,255,255,0.25);margin:4px 0 0;">301 W Bay Street, Suite 14167, Jacksonville, FL 32202</p>
    <p style="font-size:11px;color:rgba(255,255,255,0.25);margin:4px 0 0;">(904) 740-8835 · ContactUs@sophisticatedsignatures.com</p>
  </div>
`;

const bookingDetails = (booking) => `
  <table style="width:100%;border-collapse:collapse;margin:20px 0;">
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;color:#6B7B74;font-size:13px;width:140px;">Service</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#1E2923;">${booking.service}</td>
    </tr>
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;color:#6B7B74;font-size:13px;">Date</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#1E2923;">${formatDate(booking.appointment_date)}</td>
    </tr>
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;color:#6B7B74;font-size:13px;">Time</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#1E2923;">${formatTime(booking.appointment_time)}</td>
    </tr>
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;color:#6B7B74;font-size:13px;">Location</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#1E2923;">${locationLabel(booking.location_type)}</td>
    </tr>
    ${booking.location_type === 'mobile' && booking.client_address ? `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;color:#6B7B74;font-size:13px;">Address</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#1E2923;">${booking.client_address}</td>
    </tr>` : ''}
    ${booking.amount ? `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;color:#6B7B74;font-size:13px;">Amount Paid</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#1E2923;font-weight:500;">$${Number(booking.amount).toLocaleString()}</td>
    </tr>` : ''}
  </table>
`;

exports.confirmation = (booking) => ({
  subject: `Appointment Confirmed — ${formatDate(booking.appointment_date)}`,
  html: `
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:560px;margin:0 auto;background:#fff;">
      ${header}
      <div style="padding:32px 24px;">
        <p style="font-size:15px;color:#1E2923;">Dear ${booking.first_name},</p>
        <p style="font-size:14px;color:#4A5C53;line-height:1.7;">Your appointment has been confirmed. Below are the details of your upcoming signing.</p>
        ${bookingDetails(booking)}
        <p style="font-size:13px;color:#4A5C53;line-height:1.7;">If you need to reschedule or cancel, please contact us at <a href="tel:+19047408835" style="color:#C9A098;">(904) 740-8835</a> or reply to this email.</p>
        <p style="font-size:14px;color:#1E2923;margin-top:24px;">With precision and professionalism,<br><strong>Sophisticated Signatures</strong></p>
      </div>
      ${footer}
    </div>
  `
});

exports.ownerNotification = (booking) => ({
  subject: `New Booking — ${booking.first_name} ${booking.last_name} · ${formatDate(booking.appointment_date)}`,
  html: `
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:560px;margin:0 auto;background:#fff;">
      ${header}
      <div style="padding:32px 24px;">
        <p style="font-size:15px;color:#1E2923;">New appointment booked:</p>
        <p style="font-size:14px;color:#4A5C53;"><strong>Client:</strong> ${booking.first_name} ${booking.last_name}</p>
        <p style="font-size:14px;color:#4A5C53;"><strong>Email:</strong> ${booking.email}</p>
        ${booking.phone ? `<p style="font-size:14px;color:#4A5C53;"><strong>Phone:</strong> ${booking.phone}</p>` : ''}
        ${bookingDetails(booking)}
        ${booking.notes ? `<p style="font-size:13px;color:#4A5C53;"><strong>Notes:</strong> ${booking.notes}</p>` : ''}
      </div>
      ${footer}
    </div>
  `
});

exports.reminder = (booking) => ({
  subject: `Appointment Reminder — Tomorrow at ${formatTime(booking.appointment_time)}`,
  html: `
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:560px;margin:0 auto;background:#fff;">
      ${header}
      <div style="padding:32px 24px;">
        <p style="font-size:15px;color:#1E2923;">Dear ${booking.first_name},</p>
        <p style="font-size:14px;color:#4A5C53;line-height:1.7;">This is a friendly reminder that your appointment is tomorrow.</p>
        ${bookingDetails(booking)}
        <p style="font-size:13px;color:#4A5C53;line-height:1.7;">If you need to reschedule or cancel, please contact us at <a href="tel:+19047408835" style="color:#C9A098;">(904) 740-8835</a>.</p>
        <p style="font-size:14px;color:#1E2923;margin-top:24px;">We look forward to seeing you,<br><strong>Sophisticated Signatures</strong></p>
      </div>
      ${footer}
    </div>
  `
});

exports.cancellation = (booking) => ({
  subject: `Appointment Cancelled — ${formatDate(booking.appointment_date)}`,
  html: `
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:560px;margin:0 auto;background:#fff;">
      ${header}
      <div style="padding:32px 24px;">
        <p style="font-size:15px;color:#1E2923;">Dear ${booking.first_name},</p>
        <p style="font-size:14px;color:#4A5C53;line-height:1.7;">Your appointment scheduled for <strong>${formatDate(booking.appointment_date)}</strong> at <strong>${formatTime(booking.appointment_time)}</strong> has been cancelled.</p>
        <p style="font-size:14px;color:#4A5C53;line-height:1.7;">If you'd like to rebook, please visit our website or contact us directly.</p>
        <p style="font-size:14px;color:#1E2923;margin-top:24px;">Best regards,<br><strong>Sophisticated Signatures</strong></p>
      </div>
      ${footer}
    </div>
  `
});

exports.reschedule = (booking, oldDate, oldTime) => ({
  subject: `Appointment Rescheduled — ${formatDate(booking.appointment_date)}`,
  html: `
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:560px;margin:0 auto;background:#fff;">
      ${header}
      <div style="padding:32px 24px;">
        <p style="font-size:15px;color:#1E2923;">Dear ${booking.first_name},</p>
        <p style="font-size:14px;color:#4A5C53;line-height:1.7;">Your appointment has been rescheduled from <strong>${formatDate(oldDate)}</strong> at <strong>${formatTime(oldTime)}</strong>.</p>
        <p style="font-size:14px;color:#4A5C53;line-height:1.7;">Here are your updated appointment details:</p>
        ${bookingDetails(booking)}
        <p style="font-size:13px;color:#4A5C53;line-height:1.7;">If you have any questions, please contact us at <a href="tel:+19047408835" style="color:#C9A098;">(904) 740-8835</a>.</p>
        <p style="font-size:14px;color:#1E2923;margin-top:24px;">Best regards,<br><strong>Sophisticated Signatures</strong></p>
      </div>
      ${footer}
    </div>
  `
});
