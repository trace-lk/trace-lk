const { isProduction } = require("./config");
const nodemailer = require("nodemailer");
const logger = require("./logger");

/**
 * Send Email Notification helper using configured Gmail SMTP or Ethereal fallback
 * @param {Object} options { to, subject, html, text, replyTo, allowTestFallback }
 */
const sendEmail = async ({ to, subject, html, text, replyTo, allowTestFallback = true }) => {
  try {
    let transporter;
    const cleanUser = (process.env.EMAIL_USER || "").trim();
    const cleanPass = (process.env.EMAIL_PASS || "").replace(/\s+/g, "").trim();

    const isRealConfigured =
      cleanUser &&
      cleanPass &&
      !cleanUser.includes("your_gmail_address");

    if (isRealConfigured) {
      const port = parseInt(process.env.EMAIL_PORT || "587", 10);
      logger.info({ to, subject }, "[SMTP] Dispatching email");
      transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || "smtp.gmail.com",
        port,
        secure: port === 465,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
        auth: {
          user: cleanUser,
          pass: cleanPass,
        },
      });
    } else if (allowTestFallback) {
      if (isProduction()) {
        throw new Error("SMTP is not configured");
      }
      logger.info({ to }, "[SMTP Test] Dispatching test email via Ethereal");
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    } else {
      return { success: false, error: "SMTP credentials are missing" };
    }

    const mailOptions = {
      from: `"TRACE Event Hub" <${process.env.EMAIL_USER || "admin@trace.lk"}>`,
      to,
      subject,
      html,
      text,
    };

    if (replyTo) {
      mailOptions.replyTo = replyTo;
    }

    const info = await transporter.sendMail(mailOptions);

    if (!isRealConfigured) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      logger.info({ previewUrl }, "Preview Email URL");
      return { success: true, previewUrl };
    }

    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error({ err: error.message }, "[SMTP Error] Failed to send email");
    return { success: false, error: error.message };
  }
};

module.exports = { sendEmail };
