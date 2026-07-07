// server.js
// Webhook do Dialogflow ES para rodar no Render, usando a API gratuita do Gemini
// (Google AI Studio - não precisa de faturamento no Google Cloud)

const express = require('express');
const fetch = require('node-fetch');

const app = express();
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const PORT = process.env.PORT || 3000;

const SYSTEM_PROMPT = `Você é o assistente virtual da Clínica Vida Mais.
Responda de forma curta, educada e natural, em português.
Você NÃO tem acesso a agenda real - se o paciente quiser marcar, cancelar ou reagendar uma consulta,
oriente-o a dizer claramente "quero marcar consulta", "quero cancelar" ou "quero reagendar",
para que o fluxo estruturado do bot possa continuar. Não invente disponibilidade de horários nem confirme agendamentos.`;

// Rota de teste, só para confirmar que o servidor está de pé
app.get('/', (req, res) => {
  res.send('Webhook Clínica Vida Mais está no ar.');
});

// Rota que o Dialogflow ES vai chamar
app.post('/webhook', async (req, res) => {
  try {
    const queryText = req.body.queryResult?.queryText || '';
    const intentName = req.body.queryResult?.intent?.displayName || '';

    // Só usa IA generativa no Fallback (quando o Dialogflow não entendeu bem)
    if (intentName !== 'Default Fallback Intent') {
      return res.json({ fulfillmentText: 'OK' });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

    const geminiResponse = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: queryText }]
          }
        ]
      })
    });

    const data = await geminiResponse.json();

    // LOG TEMPORÁRIO DE DEBUG - remover depois de identificar o problema
    console.log('Status HTTP do Gemini:', geminiResponse.status);
    console.log('Resposta bruta do Gemini:', JSON.stringify(data));

    if (data.error) {
      console.error('Gemini retornou erro:', data.error.message);
    }

    const respostaIA =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Desculpe, não consegui entender. Pode reformular?';

    return res.json({ fulfillmentText: respostaIA });

  } catch (err) {
    console.error('Erro no webhook:', err);
    return res.json({
      fulfillmentText: 'Desculpe, tive um problema técnico. Pode repetir, por favor?'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Webhook rodando na porta ${PORT}`);
});
