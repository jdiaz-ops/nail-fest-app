/** The team's WhatsApp as a «¿Dudas? Escríbenos por WhatsApp» link on Manicuristas Imparables (the team, 2027-01-02:
 * «esconde whatsapp, únicamente, en todo»): its page's footer, «Mi congreso», the kit, the payment result and the emails.
 * Only these links — the phone field, the reminders and «Compartir por WhatsApp» stay. Turning this on brings them back. */
export const SHOW_HELP_WHATSAPP = false;

/** «https://wa.me/57…» from the connection's number, or null when it's hidden or there's no number. */
export function helpWhatsappUrl(digits: string): string | null {
  return SHOW_HELP_WHATSAPP && digits.length >= 8 ? `https://wa.me/${digits}` : null;
}
