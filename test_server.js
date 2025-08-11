const axios = require('axios');

// Configuração do servidor local
const BASE_URL = 'http://localhost:3000';

async function testHealthEndpoint() {
  console.log('🔍 Testando endpoint /healthz...');
  try {
    const response = await axios.get(`${BASE_URL}/healthz`);
    console.log('✅ Status:', response.status);
    console.log('📊 Resposta:', JSON.stringify(response.data, null, 2));
    return true;
  } catch (error) {
    console.log('❌ Erro no /healthz:', error.message);
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Data:', error.response.data);
    }
    return false;
  }
}

async function testWebhookSimulation() {
  console.log('\n🔍 Testando simulação de webhook...');
  
  const webhookPayload = {
    "messages": [{
      "from": "5511999999999",
      "id": "wamid.test123",
      "timestamp": "1234567890",
      "text": {
        "body": "Olá, teste do webhook!"
      },
      "type": "text"
    }],
    "contacts": [{
      "profile": {
        "name": "Usuário Teste"
      },
      "wa_id": "5511999999999"
    }]
  };
  
  try {
    const response = await axios.post(`${BASE_URL}/webhook`, webhookPayload, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    console.log('✅ Webhook Status:', response.status);
    console.log('📊 Webhook Resposta:', JSON.stringify(response.data, null, 2));
    return true;
  } catch (error) {
    console.log('❌ Erro no webhook:', error.message);
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Data:', error.response.data);
    }
    return false;
  }
}

async function testConversationsEndpoint() {
  console.log('\n🔍 Testando endpoint /conversations...');
  try {
    const response = await axios.get(`${BASE_URL}/conversations`);
    console.log('✅ Conversations Status:', response.status);
    console.log('📊 Conversations:', JSON.stringify(response.data, null, 2));
    return true;
  } catch (error) {
    console.log('❌ Erro no /conversations:', error.message);
    return false;
  }
}

async function runTests() {
  console.log('🚀 Iniciando testes do servidor...');
  console.log('=' .repeat(50));
  
  // Aguardar um pouco para garantir que o servidor esteja pronto
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const results = {
    health: await testHealthEndpoint(),
    webhook: await testWebhookSimulation(),
    conversations: await testConversationsEndpoint()
  };
  
  console.log('\n' + '=' .repeat(50));
  console.log('📋 RESUMO DOS TESTES:');
  console.log('✅ Health endpoint:', results.health ? 'PASSOU' : 'FALHOU');
  console.log('✅ Webhook simulation:', results.webhook ? 'PASSOU' : 'FALHOU');
  console.log('✅ Conversations endpoint:', results.conversations ? 'PASSOU' : 'FALHOU');
  
  const allPassed = Object.values(results).every(result => result);
  console.log('\n🎯 RESULTADO GERAL:', allPassed ? '✅ TODOS OS TESTES PASSARAM' : '❌ ALGUNS TESTES FALHARAM');
}

// Executar os testes
runTests().catch(console.error);