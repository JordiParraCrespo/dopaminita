/** Opens WhatsApp with this written. Who gets it is chosen there. */
export function whatsappLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
