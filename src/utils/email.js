const nodemailer = require('nodemailer')

/**
 * Creates a nodemailer transporter from env variables.
 * Supports Gmail, Outlook, or any SMTP server.
 *
 * Required env vars:
 *   SMTP_HOST       — e.g. smtp.gmail.com
 *   SMTP_PORT       — e.g. 587
 *   SMTP_USER       — your email address
 *   SMTP_PASS       — app password (Gmail: Settings > Security > App passwords)
 *   EMAIL_FROM      — "EstateHub <noreply@estatehub.cy>"
 *   ADMIN_EMAIL     — where contact-form submissions go
 */
const createTransport = () =>
  nodemailer.createTransport({
    host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
    port:   Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

/**
 * sendEmail({ to, subject, html })
 * Returns true on success, throws on failure.
 */
const sendEmail = async ({ to, subject, html }) => {
  const transporter = createTransport()
  await transporter.sendMail({
    from:    process.env.EMAIL_FROM || `"EstateHub" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  })
  return true
}

// ── Templates ──────────────────────────────────────────────────────────────────

const passwordResetEmail = (resetUrl) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:sans-serif;background:#f8fafc;margin:0;padding:40px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:32px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">EstateHub</h1>
    </div>
    <div style="padding:32px;">
      <h2 style="font-size:20px;color:#1e293b;margin-top:0;">Reset your password</h2>
      <p style="color:#64748b;line-height:1.6;">
        We received a request to reset the password for your EstateHub account.
        Click the button below to set a new password. This link expires in <strong>1 hour</strong>.
      </p>
      <div style="text-align:center;margin:32px 0;">
        <a href="${resetUrl}"
          style="background:#2563eb;color:#fff;padding:14px 32px;border-radius:10px;
                 text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
          Reset password
        </a>
      </div>
      <p style="color:#94a3b8;font-size:13px;">
        If you didn't request this, you can safely ignore this email.<br>
        Your password won't change until you click the link above.
      </p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;">
      <p style="color:#cbd5e1;font-size:12px;margin:0;">
        Or copy this link: <a href="${resetUrl}" style="color:#2563eb;">${resetUrl}</a>
      </p>
    </div>
  </div>
</body>
</html>
`

const contactFormEmail = ({ name, email, subject, message }) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:sans-serif;background:#f8fafc;margin:0;padding:40px 16px;">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:24px 32px;">
      <h1 style="color:#fff;margin:0;font-size:18px;font-weight:700;">New contact form submission</h1>
    </div>
    <div style="padding:32px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px 0;color:#64748b;font-size:13px;width:80px;">From</td>
            <td style="padding:8px 0;color:#1e293b;font-weight:600;">${name}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;font-size:13px;">Email</td>
            <td style="padding:8px 0;"><a href="mailto:${email}" style="color:#2563eb;">${email}</a></td></tr>
        <tr><td style="padding:8px 0;color:#64748b;font-size:13px;">Subject</td>
            <td style="padding:8px 0;color:#1e293b;">${subject || '—'}</td></tr>
      </table>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;">
      <p style="color:#1e293b;line-height:1.7;white-space:pre-wrap;">${message}</p>
    </div>
  </div>
</body>
</html>
`

const verifyEmailTemplate = (verifyUrl, name) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:sans-serif;background:#f8fafc;margin:0;padding:40px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:32px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">EstateHub</h1>
    </div>
    <div style="padding:32px;">
      <h2 style="font-size:20px;color:#1e293b;margin-top:0;">Confirm your email</h2>
      <p style="color:#64748b;line-height:1.6;">
        Hi ${name || 'there'}, welcome to EstateHub! Please confirm your email address to activate your account.
      </p>
      <div style="text-align:center;margin:32px 0;">
        <a href="${verifyUrl}"
          style="background:#2563eb;color:#fff;padding:14px 32px;border-radius:10px;
                 text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
          Confirm email
        </a>
      </div>
      <p style="color:#94a3b8;font-size:13px;">
        If you didn't create an account, you can safely ignore this email.
      </p>
    </div>
  </div>
</body>
</html>
`

module.exports = { sendEmail, passwordResetEmail, contactFormEmail, verifyEmailTemplate }
