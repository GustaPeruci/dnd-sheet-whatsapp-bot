const { processUserInput } = require('../services/botService');
const { deleteCharacter } = require('../services/storageService');
const { removeTempFile } = require('../services/pdfService');

async function send(from, text) {
  console.log(`\nUSER> ${text}`);
  const actions = await processUserInput(from, text);

  for (const action of actions) {
    if (action.type === 'text') {
      console.log(`\nBOT> ${action.text}`);
      continue;
    }

    if (action.type === 'pdf') {
      console.log(`\nBOT> [PDF local gerado] ${action.filePath}`);
      await removeTempFile(action.filePath);
      console.log('BOT> [PDF temporário removido]');
    }
  }
}

async function run() {
  const userId = 'local-test-user@c.us';

  console.log('=== TESTE LOCAL DO BOT D&D ===');
  console.log('Este teste simula mensagens sem abrir WhatsApp.');

  await deleteCharacter(userId);

  await send(userId, '!menu');
  await send(userId, '!roll 2d20kh1');
  await send(userId, '!roll 4d6dl1');
  await send(userId, '!roll 1d8+3');

  await send(userId, '!criar simples');
  await send(userId, 'Arthas');
  await send(userId, 'Humano');
  await send(userId, 'Guerreiro');
  await send(
    userId,
    'forca 15, destreza 14, constituicao 13, inteligencia 12, sabedoria 10, carisma 8'
  );

  await send(userId, '!ver');
  await send(userId, '!editar forca 18');
  await send(userId, '!editar nivel 3');
  await send(userId, '!ver');

  await send(userId, '!criar random');
  await send(userId, '!ver');

  await send(userId, '!deletar');
  await send(userId, '!ver');

  console.log('\n=== FIM DO TESTE LOCAL ===');
}

run().catch((error) => {
  console.error('Falha no teste local:', error);
  process.exit(1);
});
