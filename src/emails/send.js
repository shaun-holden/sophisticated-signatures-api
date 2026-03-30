const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

const send = async (to, { subject, html }) => {
  try {
    await resend.emails.send({
      from: `Sophisticated Signatures <${process.env.FROM_EMAIL}>`,
      to,
      subject,
      html
    });
  } catch (err) {
    console.error('Email send failed:', err);
  }
};

module.exports = send;
