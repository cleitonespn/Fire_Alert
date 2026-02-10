
import { GoogleGenAI } from "@google/genai";
import { WeatherData } from '../types';

export const generateAlertMessage = async (weather: WeatherData): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    Atue como um Especialista em Segurança Florestal. Sua tarefa é redigir uma mensagem de WhatsApp baseada nos dados meteorológicos de hoje para ${weather.city}.
    
    DADOS DE HOJE:
    - Temperatura Máxima Prevista: ${weather.max.toFixed(1)}°C
    - Temperatura Mínima Prevista: ${weather.min.toFixed(1)}°C

    VOCÊ DEVE SEGUIR ESTE MODELO OBRIGATORIAMENTE SE A TEMPERATURA FOR ALTA (>= 28°C):

    🚨 ALERTA – ALTA TEMPERATURA / RISCO DE INCÊNDIO 🔥🌡️

    Pessoal, com as altas temperaturas previstas (máx. ~${weather.max.toFixed(1)} °C), aumentam significativamente os riscos de incêndio em máquinas florestais.

    🔧 Atenção redobrada para:
    • Limpeza diária de material combustível (palha, óleo, graxa)
    • Verificação de vazamentos de óleo/combustível
    • Checagem de escapamento, partes quentes e proteções térmicas
    • Funcionamento e fácil acesso aos extintores
    • Evitar acúmulo de resíduos próximos ao motor

    🚫 Qualquer odor estranho, fumaça ou aquecimento fora do normal, PARE a máquina imediatamente e acione a liderança/manutenção.

    Segurança em primeiro lugar. Contamos com a atenção de todos.

    INSTRUÇÕES ADICIONAIS:
    1. Se a temperatura for abaixo de 28°C, você pode suavizar o alerta, mas ainda deve mencionar a importância da limpeza preventiva dos equipamentos.
    2. Não invente dados. Use os ${weather.max.toFixed(1)}°C fornecidos.
    3. Use a formatação exatamente como solicitada (bullets, emojis, negritos).
    4. A resposta deve ser apenas o texto da mensagem para o WhatsApp.
  `;

  // Fix: Added thinkingConfig when setting maxOutputTokens as per Gemini 3 and 2.5 SDK guidelines to ensure enough tokens remain for the response content.
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      temperature: 0.2, // Baixa temperatura para manter a consistência com o modelo
      topP: 0.95,
      maxOutputTokens: 1000,
      thinkingConfig: { thinkingBudget: 500 }
    }
  });

  return response.text || "Erro ao gerar a mensagem de alerta.";
};
