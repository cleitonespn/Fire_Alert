
import { WhatsAppPayload } from '../types';

const API_URI = 'https://pcmbot.uazapi.com/send/text';

export const sendWhatsAppMessage = async (text: string, token: string, number: string): Promise<void> => {
  const payload: WhatsAppPayload = {
    number: number,
    text: text,
    delay: 1000
  };

  const response = await fetch(API_URI, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Token': token
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Erro na API WhatsApp: ${errorData || response.statusText}`);
  }
};
