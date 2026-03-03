const { BOT_PREFIX } = require('../config');
const {
  getCharacterByUser,
  updateCharacter,
  deleteCharacter
} = require('./storageService');
const { rollExpression } = require('./diceService');
const {
  formatCharacterSummary,
  editCharacterField,
  createRandomCharacter
} = require('./characterService');
const {
  hasActiveFlow,
  startSimpleCreation,
  startCompleteCreation,
  processInput,
  clearFlow
} = require('./creationFlowService');
const { generateCharacterPdf } = require('./pdfService');

function getMenuText() {
  return [
    '🎲 Menu D&D Bot',
    '!menu',
    '!criar simples',
    '!criar completo',
    '!criar random',
    '!ver',
    '!editar <campo> <valor>',
    '!roll <expressao>',
    '!pdf',
    '!deletar'
  ].join('\n');
}

function textAction(text) {
  return { type: 'text', text };
}

function pdfAction(filePath) {
  return { type: 'pdf', filePath };
}

async function processFlowMessage(userId, text) {
  const result = processInput(userId, text);

  if (!result.message) {
    return [];
  }

  if (result.done && result.character) {
    await updateCharacter(userId, result.character);
  }

  return [textAction(result.message)];
}

async function processCreateCommand(userId, args) {
  const mode = (args[0] || '').toLowerCase();

  if (!mode) {
    return [textAction('Use: !criar simples | !criar completo | !criar random')];
  }

  clearFlow(userId);

  if (mode === 'simples') {
    return [textAction(startSimpleCreation(userId))];
  }

  if (mode === 'completo') {
    return [textAction(startCompleteCreation(userId))];
  }

  if (mode === 'random') {
    const character = createRandomCharacter();
    await updateCharacter(userId, character);
    return [textAction(`Ficha random criada!\n${formatCharacterSummary(character)}`)];
  }

  return [textAction('Modo inválido. Use: simples, completo ou random.')];
}

async function processEditCommand(userId, args) {
  const field = args[0];
  const value = args.slice(1).join(' ');

  if (!field || !value) {
    return [textAction('Uso: !editar <campo> <valor>')];
  }

  const current = await getCharacterByUser(userId);
  if (!current) {
    return [textAction('Você ainda não tem ficha. Use !criar simples ou !criar completo.')];
  }

  try {
    const updated = editCharacterField(current, field, value);
    await updateCharacter(userId, updated);
    return [textAction(`Campo atualizado com sucesso!\n${formatCharacterSummary(updated)}`)];
  } catch (error) {
    return [textAction(`Erro ao editar: ${error.message}`)];
  }
}

async function processRollCommand(args) {
  const expression = args.join('');

  if (!expression) {
    return [textAction('Uso: !roll <expressao>. Ex.: !roll 2d20kh1')];
  }

  try {
    const result = rollExpression(expression);
    return [textAction(`🎲 Resultado da rolagem:\n${result.breakdown}`)];
  } catch (error) {
    return [textAction(`Erro de rolagem: ${error.message}`)];
  }
}

async function processPdfCommand(userId) {
  const character = await getCharacterByUser(userId);
  if (!character) {
    return [textAction('Você ainda não tem ficha para exportar.')];
  }

  try {
    const filePath = await generateCharacterPdf(character, userId);
    return [textAction('Gerando PDF da ficha...'), pdfAction(filePath)];
  } catch (error) {
    return [textAction(`Falha ao gerar PDF: ${error.message}`)];
  }
}

async function processUserInput(userId, text) {
  const content = String(text || '').trim();

  if (!content) {
    return [];
  }

  if (hasActiveFlow(userId) && !content.startsWith(BOT_PREFIX)) {
    return processFlowMessage(userId, content);
  }

  if (!content.startsWith(BOT_PREFIX)) {
    return [];
  }

  const withoutPrefix = content.slice(BOT_PREFIX.length).trim();
  const parts = withoutPrefix.split(/\s+/);
  const command = (parts[0] || '').toLowerCase();
  const args = parts.slice(1);

  if (command === 'menu' || command === 'help') {
    return [textAction(getMenuText())];
  }

  if (command === 'criar') {
    return processCreateCommand(userId, args);
  }

  if (command === 'ver') {
    const character = await getCharacterByUser(userId);
    if (!character) {
      return [textAction('Você ainda não tem ficha. Use !criar simples ou !criar completo.')];
    }
    return [textAction(formatCharacterSummary(character))];
  }

  if (command === 'editar') {
    return processEditCommand(userId, args);
  }

  if (command === 'roll') {
    return processRollCommand(args);
  }

  if (command === 'pdf') {
    return processPdfCommand(userId);
  }

  if (command === 'deletar') {
    const removed = await deleteCharacter(userId);
    return [textAction(removed ? 'Ficha removida com sucesso.' : 'Você não possui ficha para deletar.')];
  }

  return [textAction('Comando não reconhecido. Digite !menu para ver os comandos.')];
}

module.exports = {
  processUserInput,
  getMenuText
};
