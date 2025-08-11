require('dotenv').config()
const express = require('express')

const app = express()
app.use(express.json())

// Apenas para testar se o servidor está no ar
app.get('/', (req, res) => {
  res.send('OK - WhatsApp Webhook ativo')
})

// Rota que o Trae.ai vai chamar
app.post('/webhook', (req, res) => {
  console.log('=== WEBHOOK RECEBIDO ===')
  console.log(JSON.stringify(req.body, null, 2))
  res.sendStatus(200)
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`Servidor ouvindo em http://localhost:${PORT}`)
  console.log('Rota webhook: POST /webhook')
})
