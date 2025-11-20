import { connectEmail } from "../config/email.js";

export const sendEmail = async ({ from, to, subject, text }) => {
  const info = await connectEmail().sendMail({
    from,
    to,
    subject,
    text,
  });
  console.log("Message sent:", info.messageId);
};
