#!/usr/bin/env node

/**
 * Script de Automação para WhatsApp Test Suite
 * 
 * Este script automatiza a execução dos testes e configuração do sistema
 * baseado na configuração fornecida pelo usuário.
 */

const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Carregar configuração
let config;
try {
  config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
} catch (error) {
  console.error('❌ Erro ao carregar config.json:', error.message);
  process.exit(1);
}

class TestAutomation {
  constructor() {
    this.webhookProcess = null;
    this.ngrokProcess = null;
  }

  // Instalar dependências
  async install() {
    console.log('📦 Instalando dependências...');
    return new Promise((resolve, reject) => {
      const npm = spawn('npm', ['install'], { stdio: 'inherit', shell: true });
      npm.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Dependências instaladas com sucesso');
          resolve();
        } else {
          reject(new Error(`npm install falhou com código ${code}`));
        }
      });
    });
  }

  // Iniciar servidor webhook
  async startWebhook() {
    console.log('🚀 Iniciando servidor webhook...');
    return new Promise((resolve) => {
      this.webhookProcess = spawn('node', ['webhook_server.js'], { 
        stdio: ['inherit', 'pipe', 'pipe'],
        shell: true 
      });
      
      this.webhookProcess.stdout.on('data', (data) => {
        const output = data.toString();
        console.log(output.trim());
        
        if (output.includes('Servidor rodando na porta 3000')) {
          console.log('✅ Webhook servidor iniciado com sucesso');
          resolve();
        }
      });
      
      this.webhookProcess.stderr.on('data', (data) => {
        console.error('❌ Erro no webhook:', data.toString());
      });
      
      // Timeout para resolver mesmo se não encontrar a mensagem específica
      setTimeout(() => {
        console.log('⏰ Timeout - assumindo que o webhook foi iniciado');
        resolve();
      }, 5000);
    });
  }

  // Verificar saúde do sistema
  async healthCheck() {
    console.log('🔍 Verificando saúde do sistema...');
    
    try {
      // Verificar webhook local
      const webhookResponse = await axios.get('http://localhost:3000/healthz', {
        timeout: 5000
      });
      console.log('✅ Webhook local: OK');
      console.log('📊 Status:', webhookResponse.data);
      
      // Verificar API do 360dialog
      const apiResponse = await axios.get(`${config.credentials.baseUrl}/health`, {
        headers: {
          'D360-API-KEY': config.credentials.apiKey
        },
        timeout: 10000
      });
      console.log('✅ API 360dialog: OK');
      
      return true;
    } catch (error) {
      console.error('❌ Health check falhou:', error.message);
      return false;
    }
  }

  // Executar testes específicos
  async runTests(phoneNumber, scenario = null) {
    console.log('🧪 Executando testes...');
    
    const args = ['complete_test_suite.js', phoneNumber];
    if (scenario) {
      args.push(scenario);
    }
    
    return new Promise((resolve, reject) => {
      const testProcess = spawn('node', args, { 
        stdio: 'inherit',
        shell: true 
      });
      
      testProcess.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Testes concluídos com sucesso');
          resolve();
        } else {
          reject(new Error(`Testes falharam com código ${code}`));
        }
      });
    });
  }

  // Parar todos os processos
  async stop() {
    console.log('🛑 Parando processos...');
    
    if (this.webhookProcess) {
      this.webhookProcess.kill('SIGTERM');
      console.log('✅ Webhook parado');
    }
    
    if (this.ngrokProcess) {
      this.ngrokProcess.kill('SIGTERM');
      console.log('✅ Ngrok parado');
    }
  }

  // Mostrar métricas do sistema
  async showMetrics() {
    try {
      const response = await axios.get('http://localhost:3000/metrics', {
        timeout: 5000
      });
      
      console.log('📊 Métricas do Sistema:');
      console.log('=' .repeat(50));
      console.log(JSON.stringify(response.data, null, 2));
    } catch (error) {
      console.error('❌ Erro ao obter métricas:', error.message);
    }
  }

  // Executar fluxo completo
  async runFullFlow(phoneNumber, scenario = null) {
    try {
      console.log('🚀 Iniciando fluxo completo de testes');
      console.log('=' .repeat(50));
      
      // 1. Instalar dependências
      await this.install();
      
      // 2. Iniciar webhook
      await this.startWebhook();
      
      // 3. Aguardar um pouco para o servidor inicializar
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 4. Health check
      const isHealthy = await this.healthCheck();
      if (!isHealthy) {
        throw new Error('Sistema não está saudável');
      }
      
      // 5. Executar testes
      await this.runTests(phoneNumber, scenario);
      
      // 6. Mostrar métricas finais
      await this.showMetrics();
      
      console.log('\n🎉 Fluxo completo executado com sucesso!');
      
    } catch (error) {
      console.error('💥 Erro no fluxo completo:', error.message);
      throw error;
    }
  }
}

// Função principal
async function main() {
  const args = process.argv.slice(2);
  const automation = new TestAutomation();
  
  // Configurar handler para limpeza
  process.on('SIGINT', async () => {
    console.log('\n🛑 Interrompido pelo usuário');
    await automation.stop();
    process.exit(0);
  });
  
  if (args.length === 0) {
    console.log('🤖 WhatsApp Test Automation');
    console.log('=' .repeat(50));
    console.log('Uso:');
    console.log('  node run_tests.js <comando> [argumentos]');
    console.log('');
    console.log('Comandos disponíveis:');
    console.log('  install                    - Instalar dependências');
    console.log('  start                      - Iniciar webhook');
    console.log('  health                     - Verificar saúde do sistema');
    console.log('  test <numero> [cenario]    - Executar testes');
    console.log('  metrics                    - Mostrar métricas');
    console.log('  full <numero> [cenario]    - Executar fluxo completo');
    console.log('  stop                       - Parar processos');
    console.log('');
    console.log('Exemplos:');
    console.log('  node run_tests.js full +5511987654321');
    console.log('  node run_tests.js test +5511987654321 "Texto Simples"');
    console.log('  node run_tests.js health');
    console.log('');
    console.log('📋 Cenários disponíveis:');
    if (config.tests) {
      config.tests.forEach(test => {
        console.log(`  - ${test.scenario}`);
      });
    }
    return;
  }
  
  const command = args[0];
  
  try {
    switch (command) {
      case 'install':
        await automation.install();
        break;
        
      case 'start':
        await automation.startWebhook();
        console.log('🔄 Webhook rodando... Pressione Ctrl+C para parar');
        // Manter o processo vivo
        await new Promise(() => {});
        break;
        
      case 'health':
        await automation.healthCheck();
        break;
        
      case 'test':
        if (args.length < 2) {
          console.error('❌ Uso: node run_tests.js test <numero> [cenario]');
          process.exit(1);
        }
        await automation.runTests(args[1], args[2]);
        break;
        
      case 'metrics':
        await automation.showMetrics();
        break;
        
      case 'full':
        if (args.length < 2) {
          console.error('❌ Uso: node run_tests.js full <numero> [cenario]');
          process.exit(1);
        }
        await automation.runFullFlow(args[1], args[2]);
        break;
        
      case 'stop':
        await automation.stop();
        break;
        
      default:
        console.error(`❌ Comando desconhecido: ${command}`);
        process.exit(1);
    }
    
  } catch (error) {
    console.error('💥 Erro:', error.message);
    await automation.stop();
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = TestAutomation;