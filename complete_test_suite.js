const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Carregar configuração do arquivo config.json
let TEST_CONFIG;
try {
  const configPath = path.join(__dirname, 'config.json');
  TEST_CONFIG = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  console.log('✅ Configuração carregada do config.json');
} catch (error) {
  console.error('❌ Erro ao carregar config.json:', error.message);
  console.log('📝 Usando configuração padrão...');
  
  // Configuração de fallback
  TEST_CONFIG = {
    metadata: {
      environment: "sandbox",
      provider: "360dialog",
      description: "Canal de testes completo com mensagens, mídia, interatividade e monitoramento"
    },
    credentials: {
      apiKey: "1mZorN_sandbox",
      apiSecret: "<SEU_API_SECRET>",
      baseUrl: "https://waba-sandbox.360dialog.io"
    },
    channel: {
      number: "+491525375834",
      channelId: "<SEU_CHANNEL_ID>",
      policies: {
        typingIndicators: false,
        readReceipts: false,
        retryPolicy: 0,
        groupReplyPolicy: "MENTION_OR_PREFIX"
      }
    },
    activation: {
      optInMessage: "join",
      optInConfirmationExpected: true
    },
    webhook: {
      url: "https://<SEU_NGROK>.app/webhook",
      endpoints: {
        message: "POST /webhook",
        health: "GET /healthz",
        metrics: "GET /metrics"
      },
      timeoutMs: 5000,
      retryOn5xx: true,
      logPayload: true,
      validatePayload: {
        requiredFields: ["from", "to", "timestamp", "type", "messageId"]
      }
    },
    tests: [],
    flows: {},
    monitoring: {
      logLevel: "debug",
      storeLogs: true,
      reportFormat: "json"
    }
  };
}

// Cenários de teste definidos
const TEST_SCENARIOS = [
  {
    scenario: "Texto Simples",
    messages: [
      { type: "text", content: "Olá, tudo bem?" },
      { type: "text", content: "/help" }
    ]
  },
  {
    scenario: "Mídia",
    messages: [
      { type: "image", url: "https://example.com/photo.jpg", caption: "Confira esta foto" },
      { type: "audio", url: "https://example.com/audio.mp3" },
      { type: "video", url: "https://example.com/video.mp4" },
      { type: "document", url: "https://example.com/manual.pdf", filename: "manual.pdf" }
    ]
  },
  {
    scenario: "Template",
    messages: [
      {
        type: "template",
        name: "order_update",
        variables: ["Fabio", "Pedido #123", "Em trânsito"]
      }
    ]
  },
  {
    scenario: "Interativo",
    messages: [
      {
        type: "interactive",
        subtype: "quick_reply",
        content: "Escolha uma opção:",
        options: ["Sim", "Não"]
      },
      {
        type: "interactive",
        subtype: "list",
        content: "Selecione um serviço:",
        options: ["Seguro Auto", "Seguro Vida", "Seguro Residencial"]
      }
    ]
  },
  {
    scenario: "Localização",
    messages: [
      { type: "location", latitude: -23.5505, longitude: -46.6333 }
    ]
  },
  {
    scenario: "Chars e Emojis",
    messages: [
      { type: "text", content: "Teste de emojis 😃🎉" },
      { type: "text", content: "Caracteres especiais: <>&\"/\%" }
    ]
  },
  {
    scenario: "Load Test",
    messages: [
      { type: "batch", count: 50, content: "Teste de carga #{i}" }
    ]
  }
];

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

// Classe para executar testes
class WhatsAppTestSuite {
  constructor(config) {
    this.config = config;
    this.results = [];
    this.startTime = null;
  }

  // Método para enviar mensagem de texto
  async sendTextMessage(phoneNumber, text) {
    const payload = {
      to: phoneNumber,
      type: 'text',
      text: {
        body: text
      }
    };

    return this.sendMessage(payload, 'text');
  }

  // Método para enviar imagem
  async sendImageMessage(phoneNumber, imageUrl, caption = '') {
    const payload = {
      to: phoneNumber,
      type: 'image',
      image: {
        link: imageUrl,
        caption: caption
      }
    };

    return this.sendMessage(payload, 'image');
  }

  // Método para enviar áudio
  async sendAudioMessage(phoneNumber, audioUrl) {
    const payload = {
      to: phoneNumber,
      type: 'audio',
      audio: {
        link: audioUrl
      }
    };

    return this.sendMessage(payload, 'audio');
  }

  // Método para enviar vídeo
  async sendVideoMessage(phoneNumber, videoUrl, caption = '') {
    const payload = {
      to: phoneNumber,
      type: 'video',
      video: {
        link: videoUrl,
        caption: caption
      }
    };

    return this.sendMessage(payload, 'video');
  }

  // Método para enviar documento
  async sendDocumentMessage(phoneNumber, documentUrl, filename) {
    const payload = {
      to: phoneNumber,
      type: 'document',
      document: {
        link: documentUrl,
        filename: filename
      }
    };

    return this.sendMessage(payload, 'document');
  }

  // Método para enviar localização
  async sendLocationMessage(phoneNumber, latitude, longitude, name = '', address = '') {
    const payload = {
      to: phoneNumber,
      type: 'location',
      location: {
        latitude: latitude,
        longitude: longitude,
        name: name,
        address: address
      }
    };

    return this.sendMessage(payload, 'location');
  }

  // Método para enviar mensagem interativa (botões)
  async sendInteractiveMessage(phoneNumber, content, options, subtype = 'quick_reply') {
    let interactive;
    
    if (subtype === 'quick_reply') {
      interactive = {
        type: 'button',
        body: {
          text: content
        },
        action: {
          buttons: options.map((option, index) => ({
            type: 'reply',
            reply: {
              id: `btn_${index}`,
              title: option
            }
          }))
        }
      };
    } else if (subtype === 'list') {
      interactive = {
        type: 'list',
        body: {
          text: content
        },
        action: {
          button: 'Selecionar',
          sections: [{
            title: 'Opções',
            rows: options.map((option, index) => ({
              id: `list_${index}`,
              title: option
            }))
          }]
        }
      };
    }

    const payload = {
      to: phoneNumber,
      type: 'interactive',
      interactive: interactive
    };

    return this.sendMessage(payload, 'interactive');
  }

  // Método para enviar template
  async sendTemplateMessage(phoneNumber, templateName, variables = []) {
    const payload = {
      to: phoneNumber,
      type: 'template',
      template: {
        name: templateName,
        language: {
          code: 'pt_BR'
        },
        components: variables.length > 0 ? [{
          type: 'body',
          parameters: variables.map(variable => ({
            type: 'text',
            text: variable
          }))
        }] : []
      }
    };

    return this.sendMessage(payload, 'template');
  }

  // Função para enviar mídia (método legado mantido para compatibilidade)
  async sendMediaMessage(to, mediaType, url, caption = null, filename = null) {
    const payload = {
      to: to,
      type: mediaType,
      [mediaType]: {
        link: url,
        ...(caption && { caption }),
        ...(filename && { filename })
      }
    };
    return this.sendMessage(payload);
  }

  // Função base para enviar mensagem
  async sendMessage(payload) {
    try {
      const url = `${this.config.credentials.baseUrl}/v1/messages`;
      const headers = {
        'Content-Type': 'application/json',
        'D360-API-KEY': this.config.credentials.apiKey
      };

      const startTime = Date.now();
      const response = await axios.post(url, payload, { headers });
      const responseTime = Date.now() - startTime;

      return {
        success: true,
        messageId: response.data.messages?.[0]?.id,
        status: response.data.messages?.[0]?.message_status,
        responseTime,
        payload
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data || error.message,
        statusCode: error.response?.status,
        payload
      };
    }
  }

  // Executar um cenário específico
  async runScenario(scenario, targetNumber) {
    console.log(`\n🧪 Executando cenário: ${scenario.scenario}`);
    const scenarioResults = [];

    for (const message of scenario.messages) {
      let result;
      
      try {
        switch (message.type) {
          case "text":
            result = await this.sendTextMessage(targetNumber, message.content);
            break;
          case "image":
          case "audio":
          case "video":
          case "document":
            result = await this.sendMediaMessage(
              targetNumber, 
              message.type, 
              message.url, 
              message.caption, 
              message.filename
            );
            break;
          case "template":
            result = await this.sendTemplateMessage(
              targetNumber, 
              message.name, 
              message.variables
            );
            break;
          case "interactive":
            result = await this.sendInteractiveMessage(
              targetNumber, 
              message.subtype, 
              message.content, 
              message.options
            );
            break;
          case "location":
            result = await this.sendLocationMessage(
              targetNumber, 
              message.latitude, 
              message.longitude
            );
            break;
          case "batch":
            // Teste de carga
            console.log(`   📊 Executando teste de carga: ${message.count} mensagens`);
            for (let i = 1; i <= message.count; i++) {
              const content = message.content.replace('#{i}', i);
              result = await this.sendTextMessage(targetNumber, content);
              if (i % 10 === 0) {
                console.log(`   ✅ Enviadas ${i}/${message.count} mensagens`);
              }
              // Pequeno delay para não sobrecarregar
              await new Promise(resolve => setTimeout(resolve, 100));
            }
            break;
          default:
            console.log(`   ⚠️  Tipo de mensagem não suportado: ${message.type}`);
            continue;
        }

        if (result) {
          scenarioResults.push(result);
          if (result.success) {
            console.log(`   ✅ ${message.type}: ${result.messageId} (${result.responseTime}ms)`);
          } else {
            console.log(`   ❌ ${message.type}: ${result.error}`);
          }
        }

        // Delay entre mensagens
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.log(`   ❌ Erro no ${message.type}: ${error.message}`);
        scenarioResults.push({
          success: false,
          error: error.message,
          type: message.type
        });
      }
    }

    return {
      scenario: scenario.scenario,
      results: scenarioResults,
      success: scenarioResults.filter(r => r.success).length,
      failed: scenarioResults.filter(r => !r.success).length
    };
  }

  // Executar cenário baseado na configuração do config.json
  async runConfigScenario(targetNumber, testConfig) {
    console.log(`\n🎯 Executando cenário: ${testConfig.scenario}`);
    
    const results = [];
    
    for (let i = 0; i < testConfig.messages.length; i++) {
      const message = testConfig.messages[i];
      console.log(`\n📤 Enviando mensagem ${i + 1}/${testConfig.messages.length}: ${message.type}`);
      
      try {
        let result;
        
        switch (message.type) {
          case 'text':
            result = await this.sendTextMessage(targetNumber, message.content);
            console.log(`   📝 Texto: "${message.content}"`);
            break;
            
          case 'image':
            result = await this.sendImageMessage(targetNumber, message.url, message.caption || '');
            console.log(`   🖼️ Imagem: ${message.url}`);
            if (message.caption) console.log(`   📝 Legenda: "${message.caption}"`);
            break;
            
          case 'audio':
            result = await this.sendAudioMessage(targetNumber, message.url);
            console.log(`   🎵 Áudio: ${message.url}`);
            break;
            
          case 'video':
            result = await this.sendVideoMessage(targetNumber, message.url, message.caption || '');
            console.log(`   🎥 Vídeo: ${message.url}`);
            if (message.caption) console.log(`   📝 Legenda: "${message.caption}"`);
            break;
            
          case 'document':
            result = await this.sendDocumentMessage(targetNumber, message.url, message.filename);
            console.log(`   📄 Documento: ${message.filename} (${message.url})`);
            break;
            
          case 'template':
            result = await this.sendTemplateMessage(targetNumber, message.name, message.variables || []);
            console.log(`   📋 Template: ${message.name}`);
            if (message.variables) console.log(`   🔧 Variáveis: [${message.variables.join(', ')}]`);
            break;
            
          case 'interactive':
            result = await this.sendInteractiveMessage(targetNumber, message.content, message.options, message.subtype);
            console.log(`   🔘 Interativo (${message.subtype}): "${message.content}"`);
            console.log(`   📋 Opções: [${message.options.join(', ')}]`);
            break;
            
          case 'location':
            result = await this.sendLocationMessage(targetNumber, message.latitude, message.longitude);
            console.log(`   📍 Localização: ${message.latitude}, ${message.longitude}`);
            break;
            
          case 'batch':
            console.log(`   📦 Teste de carga: ${message.count} mensagens`);
            for (let j = 0; j < message.count; j++) {
              const batchContent = message.content.replace('#{i}', j + 1);
              result = await this.sendTextMessage(targetNumber, batchContent);
              if (j % 10 === 0) {
                console.log(`   📊 Progresso: ${j + 1}/${message.count}`);
              }
              await new Promise(resolve => setTimeout(resolve, 100)); // Delay menor para teste de carga
            }
            break;
            
          default:
            throw new Error(`Tipo de mensagem não suportado: ${message.type}`);
        }
        
        results.push({
          type: message.type,
          success: true,
          messageId: result?.messageId || 'batch',
          timestamp: new Date().toISOString()
        });
        
        console.log(`   ✅ ${message.type} enviado com sucesso`);
        
        // Aguardar entre mensagens para evitar rate limiting
        if (i < testConfig.messages.length - 1 && message.type !== 'batch') {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
      } catch (error) {
        results.push({
          type: message.type,
          success: false,
          error: error.message,
          timestamp: new Date().toISOString()
        });
        
        console.log(`   ❌ Erro ao enviar ${message.type}: ${error.message}`);
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    console.log(`\n📊 Resultado do cenário '${testConfig.scenario}':`);  
    console.log(`   ✅ Sucessos: ${successCount}/${results.length}`);
    console.log(`   ❌ Falhas: ${results.length - successCount}/${results.length}`);
    
    return {
      scenario: testConfig.scenario,
      success: successCount,
      total: results.length,
      results: results
    };
  }

  // Executar todos os testes
  async runAllTests(targetNumber) {
    console.log('🚀 Iniciando suite completa de testes WhatsApp');
    console.log(`📱 Canal: ${this.config.channel.number}`);
    console.log(`📞 Destinatário: ${targetNumber}`);
    console.log(`🔧 Provider: ${this.config.metadata.provider}`);
    
    this.startTime = Date.now();
    
    for (const scenario of TEST_SCENARIOS) {
      const result = await this.runScenario(scenario, targetNumber);
      this.results.push(result);
    }

    this.generateReport();
  }

  // Gerar relatório dos testes
  generateReport() {
    const totalTime = Date.now() - this.startTime;
    const totalTests = this.results.reduce((sum, r) => sum + r.results.length, 0);
    const totalSuccess = this.results.reduce((sum, r) => sum + r.success, 0);
    const totalFailed = this.results.reduce((sum, r) => sum + r.failed, 0);

    console.log('\n📊 RELATÓRIO FINAL DOS TESTES');
    console.log('='.repeat(50));
    console.log(`⏱️  Tempo total: ${totalTime}ms`);
    console.log(`📈 Total de testes: ${totalTests}`);
    console.log(`✅ Sucessos: ${totalSuccess}`);
    console.log(`❌ Falhas: ${totalFailed}`);
    console.log(`📊 Taxa de sucesso: ${((totalSuccess/totalTests)*100).toFixed(1)}%`);
    
    console.log('\n📋 Detalhes por cenário:');
    this.results.forEach(result => {
      console.log(`   ${result.scenario}: ${result.success}/${result.results.length} sucessos`);
    });

    // Salvar relatório em arquivo
    const report = {
      timestamp: new Date().toISOString(),
      config: this.config,
      results: this.results,
      summary: {
        totalTime,
        totalTests,
        totalSuccess,
        totalFailed,
        successRate: (totalSuccess/totalTests)*100
      }
    };

    const reportPath = path.join(__dirname, `test-report-${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n💾 Relatório salvo em: ${reportPath}`);
  }

  // Verificar saúde da API
  async healthCheck() {
    try {
      console.log('🔍 Verificando saúde da API...');
      const url = `${this.config.credentials.baseUrl}/v1/health`;
      const headers = {
        'D360-API-KEY': this.config.credentials.apiKey
      };

      const response = await axios.get(url, { headers });
      console.log('✅ API Status:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Erro na API:', error.response?.data || error.message);
      return false;
    }
  }
}

// Função principal
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 1) {
    console.log('❌ Uso: node complete_test_suite.js <numero_telefone> [cenario]');
    console.log('📞 Exemplo: node complete_test_suite.js +5511987654321');
    console.log('📞 Exemplo: node complete_test_suite.js +5511987654321 "Texto Simples"');
    console.log('\n📋 Cenários disponíveis:');
    
    // Mostrar cenários do config.json se disponível
    if (TEST_CONFIG.tests && TEST_CONFIG.tests.length > 0) {
      TEST_CONFIG.tests.forEach(test => {
        console.log(`   - ${test.scenario}`);
      });
    } else {
      TEST_SCENARIOS.forEach((s, i) => {
        console.log(`   ${i+1}. ${s.scenario}`);
      });
    }
    return;
  }

  const targetNumber = args[0];
  const specificScenario = args[1];

  console.log('🚀 Iniciando WhatsApp Test Suite');
  console.log(`📱 Número: ${targetNumber}`);
  console.log(`🎯 Cenário: ${specificScenario || 'Todos'}`);
  console.log(`🔧 Ambiente: ${TEST_CONFIG.metadata.environment}`);
  console.log(`🏢 Provider: ${TEST_CONFIG.metadata.provider}`);
  console.log('='.repeat(50));

  // Verificar se as credenciais foram configuradas
  if (TEST_CONFIG.credentials.apiKey.includes('sandbox') && 
      TEST_CONFIG.credentials.apiSecret.includes('SEU_')) {
    console.log('⚠️  ATENÇÃO: Configure suas credenciais reais primeiro!');
    console.log('1. Substitua apiKey e apiSecret no arquivo');
    console.log('2. Configure channelId e webhook URL');
    console.log('3. Acesse: https://hub.360dialog.com/');
    return;
  }

  const testSuite = new WhatsAppTestSuite(TEST_CONFIG);

  try {
    // Verificar saúde da API primeiro
    console.log('🔍 Verificando status da API...');
    const isHealthy = await testSuite.healthCheck();
    if (!isHealthy) {
      console.log('❌ API não está saudável. Verifique suas credenciais.');
      return;
    }

    if (specificScenario) {
      // Executar cenário específico
      let scenarioFound = false;
      
      // Procurar no config.json primeiro
      if (TEST_CONFIG.tests && TEST_CONFIG.tests.length > 0) {
        const testConfig = TEST_CONFIG.tests.find(test => test.scenario === specificScenario);
        if (testConfig) {
          await testSuite.runConfigScenario(targetNumber, testConfig);
          scenarioFound = true;
        }
      }
      
      // Fallback para cenários legados
      if (!scenarioFound) {
        const scenario = TEST_SCENARIOS.find(s => s.scenario === specificScenario);
        if (scenario) {
          const result = await testSuite.runScenario(scenario, targetNumber);
          console.log(`\n✅ Cenário '${specificScenario}' concluído:`);
          console.log(`   Sucessos: ${result.success}/${result.results.length}`);
          scenarioFound = true;
        }
      }
      
      if (!scenarioFound) {
        console.log(`❌ Cenário '${specificScenario}' não encontrado.`);
        console.log('📋 Cenários disponíveis:');
        
        if (TEST_CONFIG.tests && TEST_CONFIG.tests.length > 0) {
          TEST_CONFIG.tests.forEach(test => {
            console.log(`   - ${test.scenario}`);
          });
        } else {
          TEST_SCENARIOS.forEach(s => console.log(`   - ${s.scenario}`));
        }
      }
    } else {
      // Executar todos os testes
      await testSuite.runAllTests(targetNumber);
    }

    // Gerar relatório final
    testSuite.generateReport();

  } catch (error) {
    console.error('💥 Erro durante execução dos testes:', error);
    process.exit(1);
  }

  console.log('\n🎯 Testes concluídos!');
  console.log('📱 Verifique seu WhatsApp para ver as mensagens.');
  console.log('💬 Responda para testar o webhook (se estiver rodando).');
}

// Executar se chamado diretamente
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { WhatsAppTestSuite, TEST_SCENARIOS, CONVERSATION_FLOWS };