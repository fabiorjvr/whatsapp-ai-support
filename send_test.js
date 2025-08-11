const axios = require('axios');

// Configuração do canal
const CHANNEL_CONFIG = {
  channelId: "whatsapp_sandbox_1754736829803_7090",
  provider: "360dialog",
  sandboxNumber: "+491525375834",
  apiKey: "waqO6JPd5ItVEdUxEbjKD9RKXbtfP8gn",
  apiSecret: "Iw@2l5JULs9ngjOteT#iFt&5DoNAoJC3@^HZu5p*CMzNkbw2"
};

// Função para enviar mensagem
async function sendMessage(phoneNumber, message) {
  try {
    console.log(`📤 Enviando mensagem para ${phoneNumber}...`);
    
    const url = `https://waba.360dialog.io/v1/messages`;
    
    const payload = {
      to: phoneNumber,
      type: "text",
      text: {
        body: message
      }
    };
    
    const headers = {
      'Content-Type': 'application/json',
      'D360-API-KEY': CHANNEL_CONFIG.apiKey
    };
    
    const response = await axios.post(url, payload, { headers });
    
    console.log('✅ Mensagem enviada com sucesso!');
    console.log('📋 ID da mensagem:', response.data.messages?.[0]?.id);
    console.log('📋 Status:', response.data.messages?.[0]?.message_status);
    
    return response.data;
    
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:');
    
    if (error.response) {
      console.error('📋 Status HTTP:', error.response.status);
      console.error('📋 Erro:', JSON.stringify(error.response.data, null, 2));
      
      // Diagnósticos específicos
      if (error.response.status === 401) {
        console.error('🔑 Problema: API Key inválida ou expirada');
      } else if (error.response.status === 400) {
        console.error('📞 Problema: Formato do número inválido ou dados incorretos');
        console.error('💡 Dica: Use formato internacional (+5511999999999)');
      } else if (error.response.status === 403) {
        console.error('🚫 Problema: Número não autorizado no sandbox');
        console.error('💡 Dica: Adicione o número na lista de contatos do sandbox');
      } else if (error.response.status === 429) {
        console.error('⏰ Problema: Muitas requisições - aguarde um momento');
      }
    } else {
      console.error('🌐 Erro de conexão:', error.message);
    }
    
    throw error;
  }
}

// Verificar argumentos da linha de comando
if (process.argv.length < 3) {
  console.log('❌ Uso: node send_test.js <numero_telefone> [mensagem]');
  console.log('📞 Exemplo: node send_test.js +5511987654321');
  console.log('📞 Exemplo: node send_test.js +5511987654321 "Olá, teste do bot!"');
  process.exit(1);
}

const phoneNumber = process.argv[2];
const customMessage = process.argv[3] || '🤖 Teste do bot WhatsApp! Responda com "oi" ou "/help" para testar as funcionalidades.';

console.log('=== TESTE DE ENVIO WHATSAPP ===');
console.log(`📱 Canal Sandbox: ${CHANNEL_CONFIG.sandboxNumber}`);
console.log(`📞 Destinatário: ${phoneNumber}`);
console.log(`💬 Mensagem: ${customMessage}`);
console.log('\n🚀 Iniciando envio...');

sendMessage(phoneNumber, customMessage)
  .then(() => {
    console.log('\n✅ Teste concluído com sucesso!');
    console.log('📱 Verifique seu WhatsApp para ver a mensagem.');
    console.log('💬 Responda para testar o webhook (se estiver rodando).');
  })
  .catch(() => {
    console.log('\n❌ Teste falhou. Verifique os erros acima.');
    process.exit(1);
  });