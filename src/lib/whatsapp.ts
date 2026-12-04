/** Official WhatsApp Click-to-Chat (https://wa.me/). Never embed in an iframe. */
export const WHATSAPP_NUMBER = "923485061935";
export const WHATSAPP_DISPLAY = "+92 348 5061935";
export const WHATSAPP_MESSAGE = "Hello, I need help with your tours. Could you please assist me?";
export const whatsappLink = (text: string = WHATSAPP_MESSAGE) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
