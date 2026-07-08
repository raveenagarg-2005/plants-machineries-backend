import fs from "fs/promises";
import path from "path";
import { existsSync } from "fs";
import dotenv from "dotenv";
import transporter from "../config/mailer";
import { emailLogo } from "../utils/emailLogo";
import { ENV } from "../config/env.config";


interface Replacements {
  [key: string]: string;
}

interface MailOptions {
  to: string;
  subject: string;
  templateName: string;
  replacements: Replacements;
  from?: string;
}

export const mailSender = async ({
  to,
  subject,
  templateName,
  replacements,
  from = ENV.EMAIL_USER || "no-reply@example.com",
}: MailOptions) => {
  try {
    const templateDir = path.join(__dirname, "..", "public", "email_templates");
    const templatePath = path.join(templateDir, `${templateName}.html`);
    if (!existsSync(templatePath)) {
      throw new Error(`Email template not found at: ${templatePath}`);
    }

    // Load and process template
    let html = await fs.readFile(templatePath, "utf-8");

    html = Object.entries({ ...replacements, ...emailLogo }).reduce((acc, [key, value]) => {
      const regex = new RegExp(`{{${key}}}`, "g");
      return acc.replace(regex, value);
    }, html);
    // Use SendGrid transporter (Nodemailer-style)
    await transporter.sendMail({
      to,
      from,
      subject,
      html,
    });

    console.log(`✅ Email sent to ${to}`);
    return { success: true };
  } catch (error: any) {
    console.error("❌ Email sending failed:", error.response?.body || error.message);
    return { error: true, message: error.message };
  }
};



// import fs from "fs/promises";
// import path from "path";
// import { existsSync } from "fs";
// import dotenv from "dotenv";
// import transporter from "../config/mailer";

// dotenv.config();

// interface Replacements {
//   [key: string]: string;
// }

// interface MailOptions {
//   to: string;
//   subject: string;
//   templateName: string;
//   replacements: Replacements;
//   from?: string;
// }

// export const mailSender = async ({
//   to,
//   subject,
//   templateName,
//   replacements,
//   from = ENV.EMAIL_USER || "no-reply@example.com", // fallback
// }: MailOptions) => {
//   try {
//     // const isDev = ENV.NODE_ENV !== "production";

//     const templateDir = path.join(__dirname, "..", "public", "email_templates");

//     const templatePath = path.join(templateDir, `${templateName}.html`);

//     if (!existsSync(templatePath)) {
//       throw new Error(`Email template not found at: ${templatePath}`);
//     }

//     // Load template
//     let html = await fs.readFile(templatePath, "utf-8");

//     // Replace {{placeholders}} with actual content
//     html = Object.entries(replacements).reduce((acc, [key, value]) => {
//       const regex = new RegExp(`{{${key}}}`, "g");
//       return acc.replace(regex, value);
//     }, html);

//     const mailOptions = {
//       from,
//       to,
//       subject,
//       html,
//     };

//     const info = await transporter.sendMail(mailOptions);
//     return info;
//   } catch (error: any) {
//     console.error("Email sending failed:", error);
//     return { error: true, message: error.message };
//   }
// };
