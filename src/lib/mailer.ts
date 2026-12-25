/**
 * Sends mail from public pages, with the same settings as the CMS. EmDash only
 * offers its own mail function to signed-in requests.
 */
import * as resend from "../emdash/resend-email";
import * as smtp from "../emdash/smtp-email";
import { siteConfig } from "../config/site.config";

export interface Mail {
  subject: string;
  text: string;
  replyTo?: string;
}

/** Sends to the company address. Throws unless a mail server accepted it. */
export async function sendToCompany(mail: Mail, source: string) {
  const transport = [smtp, resend].find(({ isConfigured }) => isConfigured());
  if (!transport) throw new Error("No mail transport is configured");
  const to = process.env.ENQUIRY_EMAIL || siteConfig.email;
  await transport.deliver({ message: { ...mail, to }, source });
}
