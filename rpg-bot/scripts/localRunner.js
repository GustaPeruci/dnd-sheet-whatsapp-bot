const readline = require('readline');
const { processUserInput } = require('../services/botService');
const { removeTempFile } = require('../services/pdfService');

let currentUserId = 'local-cli-user@c.us';

function showHelp() {
  console.log('Comandos do runner local:');
  console.log('/help               Mostra ajuda');
  console.log('/user <id>          Troca usuário simulado');
  console.log('/whoami             Mostra usuário atual');
  console.log('/exit               Sai');
  console.log('Qualquer outra linha é enviada ao bot, ex: !menu, !criar simples');
}

async function handleLine(line) {
  const text = String(line || '').trim();

  if (!text) {
    return;
  }

  if (text === '/help') {
    showHelp();
    return;
  }

  if (text === '/whoami') {
    console.log(`Usuário atual: ${currentUserId}`);
    return;
  }

  if (text.startsWith('/user ')) {
    const newUser = text.slice(6).trim();
    if (!newUser) {
      console.log('Informe um id válido. Ex: /user tester-1@c.us');
      return;
    }

    currentUserId = newUser;
    console.log(`Usuário alterado para: ${currentUserId}`);
    return;
  }

  if (text === '/exit') {
    process.exit(0);
  }

  console.log(`USER(${currentUserId})> ${text}`);
  const actions = await processUserInput(currentUserId, text);

  if (!actions.length) {
    console.log('BOT> [sem resposta]');
    return;
  }

  for (const action of actions) {
    if (action.type === 'text') {
      console.log(`BOT> ${action.text}`);
      continue;
    }

    if (action.type === 'pdf') {
      console.log(`BOT> [PDF gerado localmente] ${action.filePath}`);
      await removeTempFile(action.filePath);
      console.log('BOT> [PDF temporário removido]');
    }
  }
}

async function run() {
  console.log('=== LOCAL RUNNER (sem WhatsApp Web) ===');
  showHelp();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true
  });

  rl.on('line', (line) => {
    handleLine(line).catch((error) => {
      console.error('Erro no runner local:', error.message);
    });
  });
}

run().catch((error) => {
  console.error('Falha ao iniciar runner local:', error);
  process.exit(1);
});
