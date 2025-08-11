const axios = require('axios');

// Configuração alternativa usando Twilio Sandbox
const TWILIO_CONFIG = {
  accountSid: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', // Substitua pelo seu Account SID
  authToken: 'your_auth_token_here', // Substitua pelo seu Auth Token
  sandboxNumber: '+14155238886', // Número sandbox padrão do Twilio
  webhookUrl: 'https://cfce8b70b0af.ngrok-free.app/webhook'
};

// Função para enviar mensagem via Twilio
async function sendTwilioMessage(toNumber, message) {
  try {
    console.log('📤 Enviando mensagem via Twilio...');
    console.log(`📞 Para: ${toNumber}`);
    console.log(`💬 Mensagem: ${message}`);
    
    const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_CONFIG.accountSid}/Messages.json`;
    
    const params = new URLSearchParams();
    params.append('From', `whatsapp:${TWILIO_CONFIG.sandboxNumber}`);
    params.append('To', `whatsapp:${toNumber}`);
    params.append('Body', message);
    
    const auth = Buffer.from(`${TWILIO_CONFIG.accountSid}:${TWILIO_CONFIG.authToken}`).toString('base64');
    
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${auth}`
    };
    
    const response = await axios.post(url, params, { headers });
    
    console.log('✅ Mensagem enviada via Twilio!');
    console.log('📋 SID da mensagem:', response.data.sid);
    console.log('📋 Status:', response.data.status);
    
    return response.data;
    
  } catch (error) {
    console.error('❌ Erro ao enviar via Twilio:');
    
    if (error.response) {
      console.error('📋 Status:', error.response.status);
      console.error('📋 Erro:', error.response.data);
      
      if (error.response.status === 401) {
        console.error('🔑 Problema: Credenciais inválidas');
        console.error('💡 Verifique Account SID e Auth Token');
      } else if (error.response.status === 400) {
        console.error('📞 Problema: Número não autorizado no sandbox');
        console.error('💡 Envie "join <sandbox-name>" para o número sandbox primeiro');
      }
    } else {
      console.error('🌐 Erro:', error.message);
    }
    
    throw error;
  }
}

// Função para configurar webhook do Twilio
async function configureTwilioWebhook() {
  try {
    console.log('🔧 Configurando webhook do Twilio...');
    
    const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_CONFIG.accountSid}/IncomingPhoneNumbers.json`;
    
    const auth = Buffer.from(`${TWILIO_CONFIG.accountSid}:${TWILIO_CONFIG.authToken}`).toString('base64');
    
    const headers = {
      'Authorization': `Basic ${auth}`
    };
    
    const response = await axios.get(url, { headers });
    
    console.log('📋 Números disponíveis:', response.data.incoming_phone_numbers.length);
    
    // Configurar webhook para o primeiro número encontrado
    if (response.data.incoming_phone_numbers.length > 0) {
      const phoneNumberSid = response.data.incoming_phone_numbers[0].sid;
      
      const updateUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_CONFIG.accountSid}/IncomingPhoneNumbers/${phoneNumberSid}.json`;
      
      const updateParams = new URLSearchParams();
      updateParams.append('SmsUrl', TWILIO_CONFIG.webhookUrl);
      updateParams.append('SmsMethod', 'POST');
      
      const updateHeaders = {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${auth}`
      };
      
      await axios.post(updateUrl, updateParams, { headers: updateHeaders });
      
      console.log('✅ Webhook configurado com sucesso!');
    }
    
  } catch (error) {
    console.error('❌ Erro ao configurar webhook:', error.response?.data || error.message);
  }
}

// Script principal
async function main() {
  console.log('=== TESTE ALTERNATIVO - TWILIO SANDBOX ===\n');
  
  if (process.argv.length < 3) {
    console.log('❌ Uso: node twilio_test.js <numero_telefone> [mensagem]');
    console.log('📞 Exemplo: node twilio_test.js +5511987654321');
    console.log('\n📋 INSTRUÇÕES TWILIO:');
    console.log('1. Acesse: https://console.twilio.com/');
    console.log('2. Vá para WhatsApp Sandbox');
    console.log('3. Copie Account SID e Auth Token');
    console.log('4. Atualize as credenciais neste arquivo');
    console.log('5. Envie "join <sandbox-name>" para +14155238886');
    return;
  }
  
  const phoneNumber = process.argv[2];
  const message = process.argv[3] || '🤖 Teste do bot WhatsApp via Twilio! Responda com "oi" para testar.';
  
  console.log(`📱 Sandbox Twilio: ${TWILIO_CONFIG.sandboxNumber}`);
  console.log(`📞 Destinatário: ${phoneNumber}`);
  console.log(`💬 Mensagem: ${message}`);
  
  // Verificar se as credenciais foram configuradas
  if (TWILIO_CONFIG.accountSid.includes('xxx') || TWILIO_CONFIG.authToken.includes('your_')) {
    console.log('\n⚠️  ATENÇÃO: Configure suas credenciais do Twilio primeiro!');
    console.log('1. Substitua accountSid e authToken no arquivo');
    console.log('2. Acesse: https://console.twilio.com/us1/develop/sms/try-it-out/whatsapp-learn');
    return;
  }
  
  try {
    // Configurar webhook
    await configureTwilioWebhook();
    
    console.log('\n🚀 Enviando mensagem...');
    
    // Enviar mensagem
    await sendTwilioMessage(phoneNumber, message);
    
    console.log('\n✅ Teste concluído!');
    console.log('📱 Verifique seu WhatsApp.');
    console.log('💬 Responda para testar o webhook.');
    
  } catch (error) {
    console.log('\n❌ Teste falhou.');
    console.log('💡 Dicas:');
    console.log('- Verifique suas credenciais do Twilio');
    console.log('- Confirme se enviou "join <sandbox-name>" primeiro');
    console.log('- Use formato internacional (+5511999999999)');
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = { sendTwilioMessage, configureTwilioWebhook };