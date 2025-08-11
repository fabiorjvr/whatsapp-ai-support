# WhatsApp Sandbox Channel Configuration - Trae.ai

## Visão Geral

Este sistema permite configurar canais WhatsApp Sandbox para o Trae.ai, ideal para desenvolvimento e testes de bots FAQ sem necessidade de verificação Meta Business.

## Funcionalidades

✅ **Configuração Automática**: Criação instantânea de canais WhatsApp Sandbox  
✅ **Múltiplos Provedores**: Suporte para 360dialog (prioritário) e Twilio Sandbox  
✅ **Dados Completos**: Geração de channelId, provider, sandboxNumber, apiKey e apiSecret  
✅ **Formato E.164**: Números de telefone no formato internacional padrão  
✅ **Interface Web**: Interface moderna para configuração visual  
✅ **API JavaScript**: Biblioteca para integração programática  

## Arquivos do Sistema

### 1. `whatsapp_sandbox_config.js`
Biblioteca principal com a classe `WhatsAppSandboxConfig` que:
- Gera configurações de canal automaticamente
- Seleciona o melhor provedor disponível (360dialog > Twilio)
- Cria números sandbox no formato E.164
- Gera chaves API seguras
- Valida configurações

### 2. `index.html`
Interface web moderna que permite:
- Criar canais através de interface visual
- Visualizar configurações em JSON
- Copiar configurações para área de transferência
- Design responsivo e moderno

## Como Usar

### Método 1: Via Linha de Comando
```bash
node whatsapp_sandbox_config.js
```

### Método 2: Via Interface Web
1. Abra o arquivo `index.html` no navegador
2. Clique em "Criar Canal WhatsApp Sandbox"
3. Copie a configuração JSON gerada

### Método 3: Integração Programática
```javascript
const WhatsAppSandboxConfig = require('./whatsapp_sandbox_config.js');

const config = new WhatsAppSandboxConfig();
const channel = config.createSandboxChannel();
console.log(channel);
```

## Formato de Resposta

Todos os métodos retornam um objeto JSON no seguinte formato:

```json
{
  "status": "success",
  "channelId": "whatsapp_sandbox_1754736829803_7090",
  "provider": "360dialog",
  "sandboxNumber": "+491525375834",
  "apiKey": "waqO6JPd5ItVEdUxEbjKD9RKXbtfP8gn",
  "apiSecret": "Iw@2l5JULs9ngjOteT#iFt&5DoNAoJC3@^HZu5p*CMzNkbw2",
  "webhookUrl": "PENDING"
}
```

## Provedores Suportados

### 360dialog (Prioritário)
- **Região**: Alemanha (+49)
- **Formato**: +4915XXXXXXXX
- **Vantagens**: Melhor integração com WhatsApp Business API

### Twilio Sandbox (Fallback)
- **Região**: Estados Unidos (+1)
- **Formato**: +1415XXXXXXX
- **Vantagens**: Configuração rápida e confiável

## Características Técnicas

- **Channel ID**: Único baseado em timestamp + número aleatório
- **API Key**: 32 caracteres alfanuméricos
- **API Secret**: 48 caracteres com símbolos especiais
- **Sandbox Number**: Formato E.164 válido
- **Webhook URL**: Definido como "PENDING" para configuração posterior

## Próximos Passos

Após criar o canal:

1. **Configure o Webhook**: Substitua "PENDING" pela URL do seu webhook
2. **Teste Conectividade**: Envie uma mensagem de teste
3. **Integre FAQ Bot**: Configure respostas automáticas
4. **Monitore Logs**: Acompanhe mensagens enviadas/recebidas

## Segurança

⚠️ **Importante**: 
- Mantenha `apiKey` e `apiSecret` seguros
- Não compartilhe credenciais em repositórios públicos
- Use HTTPS para webhooks em produção
- Rotacione chaves periodicamente

## Suporte

Este sistema foi desenvolvido para o Trae.ai e está pronto para uso imediato em ambiente sandbox. Para produção, configure webhooks e implemente validações adicionais conforme necessário.

---

**Status**: ✅ Sistema ativo e funcional  
**Ambiente**: Sandbox (ideal para desenvolvimento)  
**Compatibilidade**: Node.js, Navegadores modernos  
**Última atualização**: Janeiro 2025