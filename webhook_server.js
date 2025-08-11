require('dotenv').config();
const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuração do sistema
const CONFIG = {
  credentials: {
    apiKey: process.env.D360_API_KEY,
    baseUrl: process.env.D360_BASE_URL || 'https://waba-sandbox.360dialog.io',
    sandboxNumber: process.env.D360_SANDBOX_NUMBER || '+491525375834'
  },
  ai: {
    provider: 'groq',
    apiKey: process.env.GROQ_API_KEY,
    model: 'llama-3.1-70b-versatile',
    maxTokens: 300,
    temperature: 0.7,
    systemPrompt: `Você é RENAN MUSK, assistente virtual simpático do Bradesco.
PERSONALIDADE:
- Cumprimente pelo nome quando souber
- Tom amigável e profissional, emojis moderados
- Prestativa e paciente`
  },
  webhook: {
    url: process.env.WEBHOOK_URL
  },
  policies: {
    groupReplyPolicy: 'MENTION_OR_PREFIX',
    typingIndicators: false,
    readReceipts: false,
    retryPolicy: 0
  }
};

// IMPORTANTE: Para usar o sandbox do 360dialog:
// 1. Acesse: https://hub.360dialog.com/
// 2. Crie uma conta gratuita
// 3. Obtenha sua API Key real
// 4. Substitua "sandbox" pela sua API Key real

// Variáveis de estatísticas e conversas
let messageStats = {
  received: 0,
  sent: 0,
  errors: 0
};

let webhookStats = {
  requests: 0,
  successful: 0,
  failed: 0
};

let flowStats = {
  welcome: 0,
  fallback: 0,
  ai_responses: 0
};

let userSessions = new Map();
let conversations = new Map();

// Função para mascarar segredos nos logs
function maskSecret(value) {
  if (!value || typeof value !== 'string') return value;
  if (value.length <= 8) return '***';
  return value.substring(0, 4) + '***' + value.substring(value.length - 4);
}

// Função para log seguro
function safeLog(message, data = {}) {
  const safeData = { ...data };
  
  // Mascarar campos sensíveis
  if (safeData.headers) {
    const safeHeaders = { ...safeData.headers };
    if (safeHeaders['D360-API-KEY']) safeHeaders['D360-API-KEY'] = maskSecret(safeHeaders['D360-API-KEY']);
    if (safeHeaders['Authorization']) safeHeaders['Authorization'] = maskSecret(safeHeaders['Authorization']);
    safeData.headers = safeHeaders;
  }
  
  if (safeData.apiKey) safeData.apiKey = maskSecret(safeData.apiKey);
  if (safeData.groqKey) safeData.groqKey = maskSecret(safeData.groqKey);
  
  console.log(message, Object.keys(safeData).length > 0 ? safeData : '');
}

// Fluxos de conversação
const CONVERSATION_FLOWS = {
  welcome: {
    trigger: "first_message",
    response: "Bem-vindo ao Trae.ai! Como posso ajudar você hoje?"
  },
  fallback: {
    trigger: "unknown",
    response: "Desculpe, não entendi. Pode reformular sua pergunta?"
  },
  idleReminder: {
    trigger: "no_activity_60s",
    response: "Você ainda está aí? Em que posso ajudar?"
  }
};

// Middleware para logging e métricas
app.use((req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    webhookStats.totalRequests++;
    
    if (res.statusCode >= 200 && res.statusCode < 300) {
      webhookStats.successful++;
    } else {
      webhookStats.failed++;
    }
    
    // Calcular tempo médio de resposta
    webhookStats.averageResponseTime = 
      (webhookStats.averageResponseTime * (webhookStats.totalRequests - 1) + responseTime) / webhookStats.totalRequests;
  });
  
  next();
});

app.use(express.json());

// Middleware para logs
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Endpoint principal do webhook
app.post('/webhook', async (req, res) => {
  try {
    console.log('🔔 Webhook recebido:', JSON.stringify(req.body, null, 2));
    
    // Responder imediatamente para a 360dialog
    res.status(200).json({ status: 'received' });
    
    // Processar mensagem em background
    processMessage(req.body);
    
  } catch (error) {
    console.error('❌ Erro no webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Função para processar mensagens
async function processMessage(data) {
  let from = 'unknown';
  try {
    // Verificar se é uma mensagem de texto
    if (!data.messages || !data.messages[0]) {
      console.log('📭 Não é uma mensagem de texto');
      return;
    }
    
    const message = data.messages[0];
    from = message.from;
    const text = message.text?.body?.trim();
    const userName = message.profile?.name || null;
    
    if (!text) {
      console.log('📭 Mensagem sem texto');
      return;
    }
    
    messageStats.received++;
    
    safeLog(`📨 Mensagem de ${from}: "${text}"`);
    
    // Atualizar/criar sessão do usuário
    if (!userSessions.has(from)) {
      userSessions.set(from, {
        firstMessage: Date.now(),
        lastActivity: Date.now(),
        messageCount: 0,
        name: userName
      });
      flowStats.welcome++;
    } else {
      const session = userSessions.get(from);
      session.lastActivity = Date.now();
      session.messageCount++;
      if (userName && !session.name) {
        session.name = userName;
      }
    }
    
    let response;
    
    // Verificar comandos especiais primeiro
    if (text.toLowerCase().includes('/help')) {
      response = '🤖 Olá! Sou o RENAN MUSK, seu assistente virtual do Bradesco!\n\n💡 Como posso ajudar:\n• Tire dúvidas sobre produtos e serviços\n• Informações sobre seguros\n• Suporte geral\n\nDigite sua pergunta e eu responderei! 😊';
    } else if (text.toLowerCase().includes('/status')) {
      response = `📊 Status do Sistema RENAN MUSK:\n\n🟢 Online e funcionando\n⏱️ Uptime: ${Math.floor(process.uptime())}s\n📨 Mensagens: ${messageStats.received} recebidas, ${messageStats.sent} enviadas\n🤖 Respostas IA: ${flowStats.ai_responses}\n👥 Usuários ativos: ${userSessions.size}`;
    } else {
      // Processar com IA para todas as outras mensagens
      response = await processWithAI(text, from, userName);
    }
    
    // Enviar resposta
    if (response) {
      await sendWhatsAppMessage(from, response);
      messageStats.sent++;
      safeLog('✅ Resposta enviada com sucesso');
    }
    
    // Log de estatísticas
    safeLog('📋 Estatísticas atuais:', {
      received: messageStats.received,
      sent: messageStats.sent,
      errors: messageStats.errors,
      activeUsers: userSessions.size,
      aiResponses: flowStats.ai_responses
    });
    
  } catch (error) {
    messageStats.errors++;
    safeLog('❌ Erro ao processar mensagem:', {
      error: error.message,
      userId: from
    });
    
    // Tentar enviar mensagem de erro
    try {
      await sendWhatsAppMessage(from, 'Desculpe, ocorreu um erro interno. Tente novamente em alguns instantes. 🤖');
    } catch (sendError) {
      safeLog('❌ Erro ao enviar mensagem de erro:', { error: sendError.message });
    }
  }
}

// Função para enviar mensagem via 360dialog
async function sendWhatsAppMessage(to, message) {
  try {
    const payload = {
      to: to,
      type: 'text',
      text: {
        body: message
      }
    };

    const response = await axios.post(
      `${CONFIG.credentials.baseUrl}/v1/messages`,
      payload,
      {
        headers: {
          'Content-Type': 'application/json',
          'D360-API-KEY': CONFIG.credentials.apiKey
        }
      }
    );

    safeLog('✅ Mensagem enviada:', {
      to: to,
      messageId: response.data.messages?.[0]?.id,
      status: response.status
    });

    return response.data;
  } catch (error) {
    safeLog('❌ Erro ao enviar mensagem:', {
      error: error.message,
      status: error.response?.status,
      data: error.response?.data
    });
    throw error;
  }
}

// Função para processar mensagem com IA Groq
async function processWithAI(userMessage, userId, userName = null) {
  try {
    // Recuperar histórico da conversa
    let conversation = conversations.get(userId) || [];
    
    // Adicionar mensagem do usuário ao histórico
    conversation.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    });
    
    // Preparar mensagens para a API
    const messages = [
      {
        role: 'system',
        content: CONFIG.ai.systemPrompt + (userName ? `\n\nO nome do usuário é: ${userName}` : '')
      },
      ...conversation.slice(-10).map(msg => ({ // Últimas 10 mensagens
        role: msg.role,
        content: msg.content
      }))
    ];

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: CONFIG.ai.model,
        messages: messages,
        max_tokens: CONFIG.ai.maxTokens,
        temperature: CONFIG.ai.temperature
      },
      {
        headers: {
          'Authorization': `Bearer ${CONFIG.ai.apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const aiResponse = response.data.choices[0].message.content;
    
    // Adicionar resposta da IA ao histórico
    conversation.push({
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date().toISOString()
    });
    
    // Salvar conversa atualizada
    conversations.set(userId, conversation);
    
    flowStats.ai_responses++;
    
    safeLog('🤖 Resposta da IA gerada:', {
      userId: userId,
      inputLength: userMessage.length,
      outputLength: aiResponse.length,
      tokensUsed: response.data.usage?.total_tokens
    });

    return aiResponse;
  } catch (error) {
    safeLog('❌ Erro ao processar com IA:', {
      error: error.message,
      status: error.response?.status,
      userId: userId
    });
    
    // Resposta de fallback
    return 'Desculpe, estou com dificuldades técnicas no momento. Pode tentar novamente em alguns instantes? 🤖';
  }
}

// ✅ ROTAS DE SAÚDE/DEBUG
app.get('/healthz', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'Bradesco AI Agent - RENAN MUSK',
    ai_provider: (CONFIG?.ai?.provider) || 'groq',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (_, res) => res.send('OK - WhatsApp Webhook ativo'));

// Endpoint para listar conversas
app.get('/conversations', (req, res) => {
  const conversationList = [];
  
  for (const [userId, messages] of conversations.entries()) {
    const session = userSessions.get(userId);
    conversationList.push({
      userId: userId,
      userName: session?.name || 'Usuário',
      messageCount: messages.length,
      lastActivity: session?.lastActivity || null,
      firstMessage: session?.firstMessage || null,
      lastMessage: messages.length > 0 ? messages[messages.length - 1] : null
    });
  }
  
  res.json({
    total: conversationList.length,
    conversations: conversationList.sort((a, b) => (b.lastActivity || 0) - (a.lastActivity || 0))
  });
});

// Endpoint para obter conversa específica
app.get('/conversation/:userId', (req, res) => {
  const userId = req.params.userId;
  const conversation = conversations.get(userId);
  const session = userSessions.get(userId);
  
  if (!conversation) {
    return res.status(404).json({
      error: 'Conversa não encontrada',
      userId: userId
    });
  }
  
  res.json({
    userId: userId,
    userName: session?.name || 'Usuário',
    session: session,
    messages: conversation,
    messageCount: conversation.length
  });
});

// Endpoint de métricas
app.get('/metrics', (req, res) => {
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();
  
  res.json({
    service: 'Bradesco AI Agent - RENAN MUSK',
    timestamp: new Date().toISOString(),
    uptime: {
      seconds: Math.floor(uptime),
      formatted: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`
    },
    memory: {
      heapUsed: memoryUsage.heapUsed,
      heapTotal: memoryUsage.heapTotal,
      external: memoryUsage.external,
      rss: memoryUsage.rss
    },
    statistics: {
      messages: messageStats,
      webhook: webhookStats,
      flows: flowStats,
      sessions: {
        active: userSessions.size,
        total: userSessions.size
      },
      conversations: {
        total: conversations.size,
        totalMessages: Array.from(conversations.values()).reduce((sum, conv) => sum + conv.length, 0)
      }
    },
    environment: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch
    },
    ai: {
      provider: CONFIG.ai.provider,
      model: CONFIG.ai.model,
      responses_generated: flowStats.ai_responses
    }
  });
});

// Endpoint para verificar webhook
app.get('/webhook', (req, res) => {
  res.json({ 
    message: 'Webhook endpoint ativo',
    service: 'Bradesco AI Agent - RENAN MUSK',
    provider: '360dialog',
    timestamp: new Date().toISOString(),
    stats: {
      totalRequests: webhookStats.requests,
      successful: webhookStats.successful,
      failed: webhookStats.failed
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor webhook rodando na porta ${PORT}`);
  console.log(`📱 Canal WhatsApp: ${CONFIG.credentials.sandboxNumber}`);
  console.log(`🔗 Webhook URL: http://localhost:${PORT}/webhook`);
  console.log(`🤖 AI Provider: ${CONFIG.ai.provider} (${CONFIG.ai.model})`);
  console.log('🎯 Aguardando mensagens...');
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  console.error('❌ Erro não capturado:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promise rejeitada:', reason);
});