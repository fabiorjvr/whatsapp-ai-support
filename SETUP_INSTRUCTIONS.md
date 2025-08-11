# 📱 Configuração WhatsApp Bot - Instruções Completas

## 🚨 PROBLEMA IDENTIFICADO
A API Key atual está **inválida ou expirada**. Você precisa obter uma API Key válida do 360dialog.

## 🔧 SOLUÇÃO - Passo a Passo

### 1️⃣ Criar Conta no 360dialog

1. **Acesse**: https://hub.360dialog.com/
2. **Clique em**: "Sign Up" ou "Create Account"
3. **Preencha** seus dados:
   - Nome
   - Email
   - Empresa
   - Telefone
4. **Confirme** seu email
5. **Faça login** na plataforma

### 2️⃣ Configurar Sandbox

1. **No painel**, vá para "Sandbox" ou "Testing"
2. **Anote** o número do sandbox (ex: +4915735983123)
3. **Copie** sua API Key (algo como: `D360-API-KEY: abc123...`)
4. **Configure** o webhook URL: `https://cfce8b70b0af.ngrok-free.app/webhook`

### 3️⃣ Atualizar Configuração

**Edite o arquivo `webhook_server.js`** e substitua:

```javascript
const CHANNEL_CONFIG = {
  channelId: "whatsapp_sandbox_1754736829803_7090",
  provider: "360dialog",
  sandboxNumber: "+4915735983123", // SEU número sandbox
  apiKey: "SUA_API_KEY_AQUI", // ⚠️ SUBSTITUA pela sua API Key real
  apiSecret: "sandbox_secret",
  webhookUrl: "https://cfce8b70b0af.ngrok-free.app/webhook"
};
```

### 4️⃣ Testar Envio de Mensagem

```bash
# Substitua pelo SEU número de telefone
node send_test.js +5511987654321 "Teste do bot!"
```

### 5️⃣ Iniciar Servidor Webhook

```bash
node webhook_server.js
```

### 6️⃣ Configurar ngrok (Opcional)

Se você não tem ngrok configurado:

1. **Baixe**: https://ngrok.com/download
2. **Execute**: `ngrok http 3000`
3. **Copie** a URL HTTPS (ex: https://abc123.ngrok.io)
4. **Atualize** o webhook no 360dialog

## 🔍 DIAGNÓSTICO DE PROBLEMAS

### ❌ Erro 401 - API Key Inválida
- ✅ Verifique se copiou a API Key corretamente
- ✅ Confirme se a conta está ativa
- ✅ Teste com uma API Key nova

### ❌ Erro 403 - Número Não Autorizado
- ✅ Adicione seu número na lista de contatos do sandbox
- ✅ Use formato internacional (+5511999999999)
- ✅ Verifique se o número está verificado

### ❌ Erro 400 - Formato Inválido
- ✅ Use formato internacional: +5511987654321
- ✅ Não use espaços ou caracteres especiais
- ✅ Inclua o código do país (+55 para Brasil)

## 🧪 TESTES DISPONÍVEIS

### Teste 1: Verificar API
```bash
node test_message.js
```

### Teste 2: Enviar Mensagem Específica
```bash
node send_test.js +SEU_NUMERO "Sua mensagem aqui"
```

### Teste 3: Iniciar Servidor
```bash
node webhook_server.js
```

## 📋 CHECKLIST FINAL

- [ ] Conta criada no 360dialog
- [ ] API Key obtida e configurada
- [ ] Número sandbox anotado
- [ ] Webhook URL configurado
- [ ] Arquivo `webhook_server.js` atualizado
- [ ] Teste de envio funcionando
- [ ] Servidor webhook rodando
- [ ] ngrok configurado (se necessário)

## 🆘 SUPORTE

Se ainda tiver problemas:

1. **Verifique** os logs de erro
2. **Confirme** se a API Key está correta
3. **Teste** com um número diferente
4. **Consulte** a documentação: https://docs.360dialog.com/

## 🎯 PRÓXIMOS PASSOS

Após configurar corretamente:

1. **Envie** uma mensagem de teste
2. **Responda** com "oi" ou "/help"
3. **Verifique** se o bot responde automaticamente
4. **Configure** triggers personalizados
5. **Implemente** funcionalidades específicas

---

**💡 Dica**: Mantenha sua API Key segura e nunca a compartilhe publicamente!