const { STANDARD_ARRAY, RACES, CLASSES } = require('../config');
const { parseAttributeDistribution } = require('../utils/validators');
const { createCharacterFromAttributes, rollSixAttributes, formatCharacterSummary } = require('./characterService');

const creationState = {};

function hasActiveFlow(userId) {
  return Boolean(creationState[userId]);
}

function clearFlow(userId) {
  delete creationState[userId];
}

function startSimpleCreation(userId) {
  creationState[userId] = {
    mode: 'simples',
    step: 'nome',
    tempCharacter: {}
  };

  return 'Criação simples iniciada. Qual o nome do personagem?';
}

function startCompleteCreation(userId) {
  creationState[userId] = {
    mode: 'completo',
    step: 'nome',
    tempCharacter: {}
  };

  return 'Criação completa iniciada. Qual o nome do personagem?';
}

function racesText() {
  return Object.keys(RACES).join(', ');
}

function classesText() {
  return CLASSES.join(', ');
}

function buildDistributionHelp(values) {
  return [
    `Distribua assim: forca 15, destreza 14, constituicao 13, inteligencia 12, sabedoria 10, carisma 8`,
    `Ou por ordem fixa (FOR, DES, CON, INT, SAB, CAR): 15,14,13,12,10,8`,
    `Valores disponíveis: [${values.join(', ')}]`
  ].join('\n');
}

function processInput(userId, input) {
  const state = creationState[userId];

  if (!state) {
    return { done: false, message: null };
  }

  const content = String(input || '').trim();

  if (!content) {
    return { done: false, message: 'Entrada vazia. Tente novamente.' };
  }

  if (state.step === 'nome') {
    state.tempCharacter.nome = content;
    state.step = 'raca';
    return { done: false, message: `Escolha a raça: ${racesText()}` };
  }

  if (state.step === 'raca') {
    if (!Object.keys(RACES).includes(content)) {
      return { done: false, message: `Raça inválida. Opções: ${racesText()}` };
    }

    state.tempCharacter.raca = content;
    state.step = 'classe';
    return { done: false, message: `Escolha a classe: ${classesText()}` };
  }

  if (state.step === 'classe') {
    if (!CLASSES.includes(content)) {
      return { done: false, message: `Classe inválida. Opções: ${classesText()}` };
    }

    state.tempCharacter.classe = content;
    state.step = 'atributos';

    if (state.mode === 'simples') {
      state.tempCharacter.available = [...STANDARD_ARRAY];
      return {
        done: false,
        message: `Use o array padrão para distribuir atributos.\n${buildDistributionHelp(state.tempCharacter.available)}`
      };
    }

    const rolled = rollSixAttributes();
    state.tempCharacter.available = rolled;
    return {
      done: false,
      message: `Valores rolados com 4d6dl1: [${rolled.join(', ')}]\n${buildDistributionHelp(rolled)}`
    };
  }

  if (state.step === 'atributos') {
    const parsed = parseAttributeDistribution(content, state.tempCharacter.available);

    if (!parsed.isValid) {
      return { done: false, message: parsed.error };
    }

    const character = createCharacterFromAttributes({
      nome: state.tempCharacter.nome,
      raca: state.tempCharacter.raca,
      classe: state.tempCharacter.classe,
      nivel: 1,
      atributos: parsed.attributes
    });

    clearFlow(userId);

    return {
      done: true,
      character,
      message: `Ficha criada com sucesso!\n${formatCharacterSummary(character)}`
    };
  }

  return { done: false, message: 'Etapa de criação desconhecida.' };
}

module.exports = {
  creationState,
  hasActiveFlow,
  clearFlow,
  startSimpleCreation,
  startCompleteCreation,
  processInput
};