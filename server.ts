import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// Create a transporter using SMTP
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_PORT === "465",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const generateEmailTemplate = (title: string, content: string, ctaText?: string, ctaUrl?: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      background-color: #050505;
      color: #ffffff;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      margin: 0;
      padding: 40px 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #0d0d0d;
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 32px;
      padding: 48px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
    }
    .header {
      margin-bottom: 40px;
    }
    .logo {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.04em;
      color: #ffffff;
      text-transform: uppercase;
    }
    .logo span {
      color: #3b82f6;
    }
    h1 {
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.03em;
      margin-bottom: 24px;
      line-height: 1.1;
    }
    p {
      font-size: 16px;
      line-height: 1.6;
      color: rgba(255, 255, 255, 0.6);
      margin-bottom: 32px;
    }
    .cta-button {
      display: inline-block;
      background-color: #3b82f6;
      color: #ffffff !important;
      text-decoration: none;
      padding: 16px 32px;
      border-radius: 16px;
      font-weight: 700;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      transition: all 0.2s ease;
    }
    .footer {
      margin-top: 48px;
      padding-top: 32px;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      font-size: 12px;
      color: rgba(255, 255, 255, 0.2);
      text-align: center;
    }
    .accent-emerald { color: #10b981; }
    .accent-blue { color: #3b82f6; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">KACHI<span>COMMUNITY</span></div>
    </div>
    <h1>${title}</h1>
    <p>${content}</p>
    ${ctaText && ctaUrl ? `<a href="${ctaUrl}" class="cta-button">${ctaText}</a>` : ''}
    <div class="footer">
      &copy; 2026 Kachi Community. All rights reserved.<br>
      You received this because you subscribed to our community events.
    </div>
  </div>
</body>
</html>
`;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/subscribe", async (req, res) => {
    const { email, name } = req.body;
    try {
      if (process.env.SMTP_USER) {
        console.log(`Attempting to send welcome email to ${email}...`);
        const title = "Welcome to the Community!";
        const content = `Hi ${name || 'there'},<br><br>We're thrilled to have you join the Kachi Community. You'll be the first to know about our upcoming high-end tech events, workshops, and exclusive meetups.`;
        
        await transporter.sendMail({
          from: `"Community Platform" <${process.env.SMTP_USER}>`,
          to: email,
          subject: "Welcome to Community Events",
          html: generateEmailTemplate(title, content, "Explore Events", process.env.APP_URL || "http://localhost:3000"),
        });
        console.log(`Welcome email sent successfully to ${email}`);
      } else {
        console.log("Mock Email (No SMTP config): Subscription for", email);
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Email error (subscribe):", error);
      res.status(500).json({ error: "Failed to send subscription email" });
    }
  });

  app.post("/api/reminder", async (req, res) => {
    const { email, eventTitle, eventDate, eventLocation } = req.body;
    try {
      if (process.env.SMTP_USER) {
        console.log(`Attempting to send reminder email to ${email} for ${eventTitle}...`);
        const title = "Event Reminder";
        const content = `Don't forget! <strong>${eventTitle}</strong> is happening soon.<br><br><strong>Date:</strong> ${eventDate}<br><strong>Location:</strong> ${eventLocation || 'Online'}<br><br>We look forward to seeing you there!`;
        
        await transporter.sendMail({
          from: `"Community Platform" <${process.env.SMTP_USER}>`,
          to: email,
          subject: `Reminder: ${eventTitle}`,
          html: generateEmailTemplate(title, content, "View Event Details", process.env.APP_URL || "http://localhost:3000"),
        });
        console.log(`Reminder email sent successfully to ${email}`);
      } else {
        console.log("Mock Email (No SMTP config): Reminder for", email, "event:", eventTitle);
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Email error (reminder):", error);
      res.status(500).json({ error: "Failed to send reminder email" });
    }
  });

  app.post("/api/new-event", async (req, res) => {
    const { emails, eventTitle, eventDescription, eventDate } = req.body;
    try {
      if (process.env.SMTP_USER && emails && emails.length > 0) {
        const title = "New Event Announced!";
        const content = `We've just announced a new event: <strong>${eventTitle}</strong>.<br><br>${eventDescription}<br><br><strong>Date:</strong> ${eventDate}`;
        
        // Send to multiple recipients (BCC to hide emails)
        await transporter.sendMail({
          from: `"Community Platform" <${process.env.SMTP_USER}>`,
          bcc: emails.join(", "),
          subject: `New Event: ${eventTitle}`,
          html: generateEmailTemplate(title, content, "Register Now", process.env.APP_URL || "http://localhost:3000"),
        });
      } else {
        console.log("Mock Email: New event announcement for", emails?.length, "subscribers");
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Email error:", error);
      res.status(500).json({ error: "Failed to send announcement email" });
    }
  });

  app.post("/api/broadcast", async (req, res) => {
    const { emails, subject, content } = req.body;
    try {
      if (process.env.SMTP_USER && emails && emails.length > 0) {
        await transporter.sendMail({
          from: `"Community Platform" <${process.env.SMTP_USER}>`,
          bcc: emails.join(", "),
          subject: subject,
          html: generateEmailTemplate(subject, content.replace(/\n/g, '<br>'), "Visit Community", process.env.APP_URL || "http://localhost:3000"),
        });
      } else {
        console.log("Mock Email: Broadcast for", emails?.length, "subscribers");
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Email error:", error);
      res.status(500).json({ error: "Failed to send broadcast email" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
