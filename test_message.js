const axios = require('axios');

// Configuração do canal
const CHANNEL_CONFIG = {
  channelId: "whatsapp_sandbox_1754736829803_7090",
  provider: "360dialog",
  sandboxNumber: "+491525375834",
  apiKey: "waqO6JPd5ItVEdUxEbjKD9RKXbtfP8gn",
  apiSecret: "Iw@2l5JULs9ngjOteT#iFt&5DoNAoJC3@^HZu5p*CMzNkbw2"
};

// Função para enviar mensagem de teste
async function sendTestMessage() {
  try {
    // IMPORTANTE: Substitua pelo seu número de telefone real no formato internacional
    // Exemplo: "+5511999999999" para um número brasileiro
    const testPhoneNumber = "+5511999999999"; // SUBSTITUA PELO SEU NÚMERO
    
    console.log('🚀 Iniciando teste de envio de mensagem...');
    console.log(`📱 Canal: ${CHANNEL_CONFIG.sandboxNumber}`);
    console.log(`📞 Enviando para: ${testPhoneNumber}`);
    
    const url = `https://waba.360dialog.io/v1/messages`;
    
    const payload = {
      to: testPhoneNumber,
      type: "text",
      text: {
        body: "🤖 Teste do bot WhatsApp! Responda com 'oi' ou '/help' para testar as funcionalidades."
      }
    };
    
    const headers = {
      'Content-Type': 'application/json',
      'D360-API-KEY': CHANNEL_CONFIG.apiKey
    };
    
    console.log('📤 Enviando mensagem...');
    
    const response = await axios.post(url, payload, { headers });
    
    console.log('✅ Mensagem enviada com sucesso!');
    console.log('📋 Resposta da API:', JSON.stringify(response.data, null, 2));
    console.log('\n📱 Verifique seu WhatsApp para ver a mensagem!');
    console.log('💬 Responda com "oi" ou "/help" para testar o bot.');
    
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:');
    
    if (error.response) {
      console.error('📋 Status:', error.response.status);
      console.error('📋 Dados:', JSON.stringify(error.response.data, null, 2));
      
      // Mensagens de erro comuns
      if (error.response.status === 401) {
        console.error('🔑 Erro de autenticação - Verifique a API Key');
      } else if (error.response.status === 400) {
        console.error('📞 Erro no formato do número ou dados inválidos');
      } else if (error.response.status === 403) {
        console.error('🚫 Acesso negado - Verifique permissões da conta');
      }
    } else {
      console.error('📋 Erro:', error.message);
    }
  }
}

// Função para verificar status da API
async function checkAPIStatus() {
  try {
    console.log('🔍 Verificando status da API 360dialog...');
    
    const url = `https://waba.360dialog.io/v1/health`;
    const headers = {
      'D360-API-KEY': CHANNEL_CONFIG.apiKey
    };
    
    const response = await axios.get(url, { headers });
    console.log('✅ API Status:', response.data);
    
  } catch (error) {
    console.error('❌ Erro ao verificar API:', error.response?.data || error.message);
  }
}

// Executar testes
async function runTests() {
  console.log('=== TESTE DE INTEGRAÇÃO WHATSAPP ===\n');
  
  // Verificar API primeiro
  await checkAPIStatus();
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Enviar mensagem de teste
  await sendTestMessage();
  
  console.log('\n=== INSTRUÇÕES ===');
  console.log('1. Verifique se recebeu a mensagem no WhatsApp');
  console.log('2. Responda com "oi" ou "/help"');
  console.log('3. Inicie o servidor webhook: node webhook_server.js');
  console.log('4. Configure o ngrok para expor o webhook publicamente');
}

// Verificar se o número foi configurado
if (process.argv.length > 2) {
  // Número fornecido como argumento: node test_message.js +5511999999999
  const phoneNumber = process.argv[2];
  console.log(`📞 Usando número fornecido: ${phoneNumber}`);
  
  // Substituir o número no código temporariamente
  const originalCode = `const testPhoneNumber = "+5511999999999";`;
  const newCode = `const testPhoneNumber = "${phoneNumber}";`;
  
  // Executar com o número fornecido
  eval(require('fs').readFileSync(__filename, 'utf8').replace(originalCode, newCode));
} else {
  console.log('⚠️  ATENÇÃO: Edite o arquivo e substitua "+5511999999999" pelo seu número real!');
  console.log('📞 Ou execute: node test_message.js +SEU_NUMERO');
  console.log('\nExemplo: node test_message.js +5511987654321\n');
  
  runTests();
}