const { processUserInput } = require('../services/botService');

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((item) => item.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : fallback;
}

async function run() {
  const existingMode = process.argv.includes('--existing');
  const userId = getArg('user', 'preview-user@c.us');

  if (!existingMode) {
    await processUserInput(userId, '!criar random');
  }

  const actions = await processUserInput(userId, '!pdf');
  const textActions = actions.filter((action) => action.type === 'text');
  const pdfAction = actions.find((action) => action.type === 'pdf');

  for (const action of textActions) {
    console.log(action.text);
  }

  if (!pdfAction) {
    throw new Error('Não foi possível gerar PDF. Verifique se existe ficha para esse usuário.');
  }

  console.log('\nPDF gerado em:');
  console.log(pdfAction.filePath);
  console.log('\nDica: para gerar com ficha existente, use: npm run pdf:preview:existing -- --user=seu-id@c.us');
}

run().catch((error) => {
  console.error('Falha ao gerar preview do PDF:', error.message);
  process.exit(1);
});
