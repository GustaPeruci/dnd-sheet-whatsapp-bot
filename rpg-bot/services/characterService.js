const { v4: uuidv4 } = require('uuid');
const {
  ATTRIBUTE_KEYS,
  RACES,
  CLASSES,
  HP_BY_CLASS,
  ALIGNMENTS
} = require('../config');
const { normalizeAttributeField } = require('../utils/validators');
const { rollAttributeScore } = require('./diceService');

function calculateModifier(score) {
  return Math.floor((score - 10) / 2);
}

function calculateProficiency(level) {
  return 2 + Math.floor((Math.max(level, 1) - 1) / 4);
}

function calculateHitPoints(characterClass, level, constitution) {
  const hitDie = HP_BY_CLASS[characterClass] || 8;
  const conMod = calculateModifier(constitution);
  const safeLevel = Math.max(1, Number(level) || 1);

  if (safeLevel === 1) {
    return Math.max(1, hitDie + conMod);
  }

  const avgPerLevel = Math.floor(hitDie / 2) + 1;
  const total = hitDie + conMod + (safeLevel - 1) * (avgPerLevel + conMod);
  return Math.max(safeLevel, total);
}

function calculateArmorClass(attributes) {
  return 10 + calculateModifier(attributes.destreza);
}

function applyRacialBonuses(baseAttributes, race) {
  const bonuses = RACES[race] || {};
  const result = { ...baseAttributes };

  for (const key of ATTRIBUTE_KEYS) {
    result[key] = (result[key] || 0) + (bonuses[key] || 0);
  }

  return result;
}

function calculateDerived(character) {
  const modifiers = {};

  for (const key of ATTRIBUTE_KEYS) {
    modifiers[key] = calculateModifier(character.atributos[key]);
  }

  const hpMax = calculateHitPoints(
    character.classe,
    character.nivel,
    character.atributos.constituicao
  );

  return {
    ...character,
    modificadores: modifiers,
    proficiencia: calculateProficiency(character.nivel),
    classeArmadura: calculateArmorClass(character.atributos),
    hp: {
      max: hpMax,
      atual: Math.min(character.hp?.atual || hpMax, hpMax)
    }
  };
}

function createCharacterFromAttributes({ nome, raca, classe, nivel = 1, atributos, alinhamento = 'Neutro' }) {
  const finalAttributes = applyRacialBonuses(atributos, raca);

  const base = {
    id: uuidv4(),
    nome,
    raca,
    classe,
    nivel,
    atributos: finalAttributes,
    modificadores: {},
    hp: { max: 1, atual: 1 },
    classeArmadura: 10,
    proficiencia: 2,
    alinhamento,
    antecedentes: '',
    pericias: [],
    equipamentos: [],
    magias: []
  };

  return calculateDerived(base);
}

function randomFromList(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function createRandomName() {
  const first = ['Ar', 'Bel', 'Cor', 'Dra', 'Ela', 'Fen', 'Gal', 'Hel', 'Iri', 'Jar'];
  const second = ['thos', 'rian', 'mir', 'dor', 'wyn', 'rick', 'len', 'dric', 'vyn', 'nor'];
  return `${randomFromList(first)}${randomFromList(second)}`;
}

function createRandomCharacter() {
  const raca = randomFromList(Object.keys(RACES));
  const classe = randomFromList(CLASSES);
  const alinhamento = randomFromList(ALIGNMENTS);

  const baseAttributes = {
    forca: rollAttributeScore(),
    destreza: rollAttributeScore(),
    constituicao: rollAttributeScore(),
    inteligencia: rollAttributeScore(),
    sabedoria: rollAttributeScore(),
    carisma: rollAttributeScore()
  };

  return createCharacterFromAttributes({
    nome: createRandomName(),
    raca,
    classe,
    nivel: 1,
    atributos: baseAttributes,
    alinhamento
  });
}

function rollSixAttributes() {
  return Array.from({ length: 6 }, () => rollAttributeScore());
}

function editCharacterField(character, field, rawValue) {
  const cloned = JSON.parse(JSON.stringify(character));
  const normalizedAttribute = normalizeAttributeField(field);

  if (normalizedAttribute) {
    const value = Number(rawValue);
    if (!Number.isInteger(value) || value < 1 || value > 30) {
      throw new Error('Atributos devem ser inteiros entre 1 e 30.');
    }

    cloned.atributos[normalizedAttribute] = value;
    return calculateDerived(cloned);
  }

  const normalizedField = String(field || '').toLowerCase();

  if (normalizedField === 'nome') {
    cloned.nome = String(rawValue || '').trim();
    if (!cloned.nome) {
      throw new Error('Nome não pode ficar vazio.');
    }
    return cloned;
  }

  if (normalizedField === 'nivel') {
    const level = Number(rawValue);
    if (!Number.isInteger(level) || level < 1 || level > 20) {
      throw new Error('Nível deve ser um inteiro entre 1 e 20.');
    }
    cloned.nivel = level;
    return calculateDerived(cloned);
  }

  if (normalizedField === 'classe') {
    if (!CLASSES.includes(rawValue)) {
      throw new Error(`Classe inválida. Use: ${CLASSES.join(', ')}`);
    }
    cloned.classe = rawValue;
    return calculateDerived(cloned);
  }

  if (normalizedField === 'raca' || normalizedField === 'raça') {
    if (!Object.keys(RACES).includes(rawValue)) {
      throw new Error(`Raça inválida. Use: ${Object.keys(RACES).join(', ')}`);
    }
    cloned.raca = rawValue;
    return cloned;
  }

  if (normalizedField === 'alinhamento') {
    cloned.alinhamento = String(rawValue || '').trim();
    return cloned;
  }

  if (normalizedField === 'antecedentes' || normalizedField === 'antecedente') {
    cloned.antecedentes = String(rawValue || '').trim();
    return cloned;
  }

  throw new Error('Campo inválido para edição.');
}

function formatCharacterSummary(character) {
  const attrs = character.atributos;
  const mods = character.modificadores;
  return [
    `🧙 ${character.nome} (${character.raca} ${character.classe})`,
    `Nível: ${character.nivel} | Alinhamento: ${character.alinhamento}`,
    `FOR ${attrs.forca} (${mods.forca >= 0 ? '+' : ''}${mods.forca})`,
    `DES ${attrs.destreza} (${mods.destreza >= 0 ? '+' : ''}${mods.destreza})`,
    `CON ${attrs.constituicao} (${mods.constituicao >= 0 ? '+' : ''}${mods.constituicao})`,
    `INT ${attrs.inteligencia} (${mods.inteligencia >= 0 ? '+' : ''}${mods.inteligencia})`,
    `SAB ${attrs.sabedoria} (${mods.sabedoria >= 0 ? '+' : ''}${mods.sabedoria})`,
    `CAR ${attrs.carisma} (${mods.carisma >= 0 ? '+' : ''}${mods.carisma})`,
    `HP: ${character.hp.atual}/${character.hp.max} | CA: ${character.classeArmadura} | Prof: +${character.proficiencia}`
  ].join('\n');
}

module.exports = {
  calculateModifier,
  calculateProficiency,
  calculateHitPoints,
  calculateDerived,
  createCharacterFromAttributes,
  createRandomCharacter,
  rollSixAttributes,
  editCharacterField,
  formatCharacterSummary
};