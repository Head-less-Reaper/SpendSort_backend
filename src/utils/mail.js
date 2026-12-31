import dotenv from "dotenv"

dotenv.config()

const sendMail = async (options) => {
    const { html, text } = buildEmailContent(options.mailgenContent);

    const { BREVO_API_KEY, MAIL_FROM } = process.env;
    if (!BREVO_API_KEY || !MAIL_FROM) throw new Error("Email not sent: set BREVO_API_KEY and MAIL_FROM");

    // Brevo's HTTPS API, because Render's free plan blocks SMTP.
    // MAIL_FROM is just the address, and must be a verified sender in Brevo.
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
            sender: { name: "SpendSort", email: MAIL_FROM },
            to: [{ email: options.email }],
            subject: options.subject,
            htmlContent: html,
            textContent: text,
        }),
        signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Email not sent: Brevo answered ${response.status} ${await response.text()}`);
};

// Emailed links open the frontend. The address is a setting, never the request's Host header,
// which an attacker can fake to receive someone's token.
const frontendLink = (path) =>
    `${(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "")}${path}`;

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);


const buildEmailContent = (content) => {
    const { name, intro, action, outro } = content.body;

    const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px;">
      <h2>Hi ${escapeHtml(name)},</h2>
      <p>${intro}</p>
      ${action ? `
        <p>${action.instructions}</p>
        <a href="${action.button.link}" style="
          display: inline-block;
          background-color: ${action.button.color || '#22BC66'};
          color: white;
          padding: 12px 24px;
          border-radius: 4px;
          text-decoration: none;
          margin: 16px 0;
        ">${action.button.text}</a>
      ` : ""}
      <p>${outro}</p>
      <hr/>
      <p style="font-size: 12px; color: #aaa;">SpendSort</p>
    </div>
  `;

    const text = `
            Hi ${name},

            ${intro}

            ${action ? `${action.instructions}\n${action.button.link}` : ""}

            ${outro}

            SpendSort
            `.trim();

    return { html, text };
};

const emailVerificationMailgenContent = (username, verificationUrl) => {
    return {
        body: {
            name: username,
            intro: "Welcome to SpendSort! We're very excited to have you on board.",
            action: {
                instructions: "To get started with SpendSort, please click here. The link works for 20 minutes:",
                button: {
                    color: "#22BC66",
                    text: "Confirm your account",
                    link: verificationUrl,
                },
            },
            outro:
                "Spotted some bugs or want to see some features in SpendSort? Feel free to share ur thoughts with us by just replying to this email...",
        },
    };
};

const passwordResetMailgenContent = (username, passwordResetUrl) => {
    return {
        body: {
            name: username,
            intro: "We received a request to reset your password.",
            action: {
                instructions: "To reset the Password, please click here. The link works once, for 20 minutes:",
                button: {
                    color: "#22BC66",
                    text: "Reset your Password",
                    link: passwordResetUrl,
                },
            },
            outro:
                "If you didn't ask for this, you can ignore this email. Your password stays the same.",
        },
    };
};

export {
    emailVerificationMailgenContent,
    frontendLink,
    passwordResetMailgenContent,
    sendMail,
};

