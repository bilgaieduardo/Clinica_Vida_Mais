// server.js
// Webhook do Dialogflow ES para rodar no Render, com IA generativa (Claude)

const express = require('express');
const fetch = require('node-fetch');

const app = express();
app.use(express.json());

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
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

    const claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5',
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        messages: [
          { role: 'user', content: queryText }
        ]
      })
    });

    const data = await claudeResponse.json();
    const textBlock = data.content?.find(c => c.type === 'text');
    const respostaIA = textBlock?.text || 'Desculpe, não consegui entender. Pode reformular?';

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
