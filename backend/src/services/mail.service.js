const transporter = require("../config/mail");

const sendMail = async ({ to, subject, text, html }) => {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) {
    throw new Error("Mail credentials (MAIL_USER / MAIL_PASS) are not configured");
  }
  if (!to || typeof to !== "string") {
    throw new Error("Recipient email address is required");
  }

  try {
    return await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.MAIL_USER,
      to,
      subject,
      text,
      ...(html ? { html } : {}),
    });
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error?.message || error);
    throw error;
  }
};

module.exports = {
  sendMail,
};