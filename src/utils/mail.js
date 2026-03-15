import { Resend } from "resend";
import dotenv from "dotenv"

dotenv.config()

console.log("API KEY:", process.env.RESEND_API_KEY);
const resend = new Resend(process.env.RESEND_API_KEY);

const sendMail = async (options) => {
    const { html, text } = buildEmailContent(options.mailgenContent);

    try {
        await resend.emails.send({
            from: "Expense Tracker <onboarding@resend.dev>",
            to: options.email,
            subject: options.subject,
            html,
            text,
        });
    } catch (error) {
        console.error(
            "Email Service Failed!! Make sure the credentials entered are valid.."
        );
    }
};


const buildEmailContent = (content) => {
    const { name, intro, action, outro } = content.body;

    const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px;">
      <h2>Hi ${name},</h2>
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
      <p style="font-size: 12px; color: #aaa;">Task Manager &mdash; <a href="http://taskmanagerlink.com">Visit us</a></p>
    </div>
  `;

    const text = `
            Hi ${name},

            ${intro}

            ${action ? `${action.instructions}\n${action.button.link}` : ""}

            ${outro}

            Task Manager — http://taskmanagerlink.com
            `.trim();

    return { html, text };
};

const emailVerificationMailgenContent = (username, verificationUrl) => {
    return {
        body: {
            name: username,
            intro: "Welcome to my Project! We're very excited to have you on board.",
            action: {
                instructions: "To get started with my Project, please click here:",
                button: {
                    color: "#22BC66",
                    text: "Confirm your account",
                    link: verificationUrl,
                },
            },
            outro:
                "Spotted some bugs or want to see some features in my project? Feel free to share ur thoughts with us by just replying to this email...",
        },
    };
};

const passwordResetMailgenContent = (username, passwordResetUrl) => {
    return {
        body: {
            name: username,
            intro: "We received a request to reset your password.",
            action: {
                instructions: "To reset the Password, please click here:",
                button: {
                    color: "#22BC66",
                    text: "Reset your Password",
                    link: passwordResetUrl,
                },
            },
            outro:
                "Spotted some bugs or want to see some features in my project? Feel free to share ur thoughts with us by just replying to this email...",
        },
    };
};

export {
    emailVerificationMailgenContent,
    passwordResetMailgenContent,
    sendMail,
};

