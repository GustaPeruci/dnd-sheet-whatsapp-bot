const fs = require('fs/promises');
const path = require('path');
const { PDFDocument } = require('pdf-lib');
const { processUserInput } = require('../services/botService');
const { deleteCharacter } = require('../services/storageService');
const { TEMPLATE_PDF } = require('../config');
const { removeTempFile } = require('../services/pdfService');

function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERT FAIL: ${message}`);
  }
}

async function ensureTestTemplatePdf() {
  try {
    await fs.access(TEMPLATE_PDF);
    return;
  } catch {
    // cria template mínimo preenchível para testes locais
  }

  await fs.mkdir(path.dirname(TEMPLATE_PDF), { recursive: true });

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]);
  const form = pdfDoc.getForm();

  const names = [
    'CharacterName',
    'ClassLevel',
    'Strength',
    'Dexterity',
    'Constitution',
    'Intelligence',
    'Wisdom',
    'Charisma',
    'HP',
    'ProficiencyBonus'
  ];

  let y = 780;
  for (const name of names) {
    const field = form.createTextField(name);
    field.addToPage(page, { x: 50, y, width: 220, height: 18 });
    y -= 30;
  }

  const bytes = await pdfDoc.save();
  await fs.writeFile(TEMPLATE_PDF, bytes);
}

async function send(userId, text) {
  console.log(`\nUSER> ${text}`);
  const actions = await processUserInput(userId, text);
  const texts = [];
  const pdfs = [];

  for (const action of actions) {
    if (action.type === 'text') {
      texts.push(action.text);
      console.log(`BOT> ${action.text}`);
    }
    if (action.type === 'pdf') {
      pdfs.push(action.filePath);
      console.log(`BOT> [PDF] ${action.filePath}`);
    }
  }

  return { actions, texts, pdfs };
}

function parseRolledValues(message) {
  const match = message.match(/\[(\d+(?:,\s*\d+)*)\]/);
  if (!match) {
    throw new Error('Não foi possível extrair os valores rolados do fluxo completo.');
  }

  return match[1].split(',').map((v) => Number(v.trim()));
}

function buildDistribution(values) {
  return [
    `forca ${values[0]}`,
    `destreza ${values[1]}`,
    `constituicao ${values[2]}`,
    `inteligencia ${values[3]}`,
    `sabedoria ${values[4]}`,
    `carisma ${values[5]}`
  ].join(', ');
}

async function run() {
  const userId = 'local-all-test-user@c.us';
  console.log('=== TESTE COMPLETO LOCAL (SEM WHATSAPP WEB) ===');

  await ensureTestTemplatePdf();
  await deleteCharacter(userId);

  let result = await send(userId, '!menu');
  assert(result.texts[0]?.includes('!criar completo'), 'Menu deve listar comandos principais.');

  result = await send(userId, '!roll 2d20kh1');
  assert(result.texts[0]?.includes('Resultado da rolagem'), 'Roll kh deve responder.');

  result = await send(userId, '!roll 4d6dl1');
  assert(result.texts[0]?.includes('Resultado da rolagem'), 'Roll dl deve responder.');

  result = await send(userId, '!roll 1d8+3');
  assert(result.texts[0]?.includes('Total:'), 'Roll com modificador deve incluir total.');

  await send(userId, '!criar completo');
  await send(userId, 'TesteCompleto');
  await send(userId, 'Elfo');
  result = await send(userId, 'Mago');

  const rolledMsg = result.texts.join('\n');
  const rolledValues = parseRolledValues(rolledMsg);
  assert(rolledValues.length === 6, 'Fluxo completo deve gerar 6 valores.');

  const distribution = buildDistribution(rolledValues);
  result = await send(userId, distribution);
  assert(result.texts[0]?.includes('Ficha criada com sucesso'), 'Fluxo completo deve finalizar criação.');

  result = await send(userId, '!ver');
  assert(result.texts[0]?.includes('TesteCompleto'), '!ver deve mostrar personagem criado.');

  result = await send(userId, '!editar nivel 3');
  assert(result.texts[0]?.includes('Nível: 3'), 'Edição de nível deve recalcular ficha.');

  result = await send(userId, '!editar forca 18');
  assert(result.texts[0]?.includes('FOR 18'), 'Edição de atributo deve refletir no resumo.');

  result = await send(userId, '!pdf');
  assert(result.pdfs.length === 1, '!pdf deve gerar um arquivo PDF local.');
  await fs.access(result.pdfs[0]);
  await removeTempFile(result.pdfs[0]);

  result = await send(userId, '!criar random');
  assert(result.texts[0]?.includes('Ficha random criada'), 'Criação random deve funcionar.');

  result = await send(userId, '!deletar');
  assert(result.texts[0]?.includes('removida'), 'Deletar deve remover ficha.');

  result = await send(userId, '!ver');
  assert(result.texts[0]?.includes('ainda não tem ficha'), 'Após deletar não deve haver ficha.');

  console.log('\n✅ TESTE COMPLETO FINALIZADO COM SUCESSO');
}

run().catch((error) => {
  console.error('\n❌ TESTE FALHOU:', error.message);
  process.exit(1);
});
