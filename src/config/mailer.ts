import axios from "axios";
import { ENV } from "./env.config";

const EXTERNAL_API_URL = "https://api.mexxstate.com/api/v1/general/emails/send";


interface SendMailOptions {
  to: string;
  from?: string;
  subject: string;
  html: string;
};

const transporter = {
  sendMail: async ({ to, subject, html }: SendMailOptions) => {
    const response = await axios.post(
      EXTERNAL_API_URL,
      {
        recipient: to,
        subject,
        html,
        product: "steelplant",
      },
      {
        headers: {
          "x-email-api-key": ENV.MEXXSTATE_EMAIL_API_KEY,
        },
      }
    );

    console.log("Email has been sent successfully.", response.data);

    return response;
  },
};

export default transporter;