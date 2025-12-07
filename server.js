require("dotenv").config({ path: __dirname + "/.env" });

const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs");

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

// DEBUG: .env check
const envPath = path.join(__dirname, ".env");
console.log("ENV PATH =", envPath);
console.log(".env exists? ->", fs.existsSync(envPath));
if (fs.existsSync(envPath)) {
  console.log("RAW .env content:\n" + fs.readFileSync(envPath, "utf8"));
}

console.log("SMTP_HOST =", process.env.SMTP_HOST);
console.log("SMTP_PORT =", process.env.SMTP_PORT);
console.log("SMTP_USER =", process.env.SMTP_USER);
console.log("OWNER_EMAIL =", process.env.OWNER_EMAIL);

// Gmail SMTP
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

transporter.verify((err, success) => {
  if (err) {
    console.error("SMTP verify error:", err);
  } else {
    console.log("✅ SMTP server ready to send emails");
  }
});

app.post("/api/contact", async (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ ok: false, error: "Missing fields" });
  }

  try {
    await transporter.sendMail({
      from: `"Portfolio Contact" <${process.env.SMTP_USER}>`,
      to: process.env.OWNER_EMAIL,
      replyTo: email,
      subject: `New message from portfolio: ${subject}`,
      html: `
        <h2>New message from your portfolio</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p><strong>Message:</strong></p>
        <p>${message.replace(/\n/g, "<br>")}</p>
      `,
    });

    await transporter.sendMail({
      from: `"Suraj Kumar" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Thank you for reaching out ✨",
      html: `
        <p>Hi ${name || "there"},</p>
        <p>Thank you for reaching out to me through my portfolio website.</p>
        <p>I have received your message and will get back to you as soon as possible.</p>
        <p style="margin-top: 16px;">Best regards,<br/>Suraj Kumar</p>
      `,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error("❌ Error sending email:", err);

    return res.status(500).json({
      ok: false,
      error: err && err.message ? err.message : "Failed to send email",
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
