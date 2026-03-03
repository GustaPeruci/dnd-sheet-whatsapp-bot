const { ATTRIBUTE_KEYS, RACES, CLASSES } = require('../config');

const ATTRIBUTE_ALIASES = {
  forca: 'forca',
  força: 'forca',
  str: 'forca',
  destreza: 'destreza',
  des: 'destreza',
  dex: 'destreza',
  constituicao: 'constituicao',
  constituição: 'constituicao',
  con: 'constituicao',
  inteligencia: 'inteligencia',
  inteligência: 'inteligencia',
  int: 'inteligencia',
  sabedoria: 'sabedoria',
  sab: 'sabedoria',
  wis: 'sabedoria',
  carisma: 'carisma',
  car: 'carisma',
  cha: 'carisma'
};

function normalizeAttributeField(field) {
  return ATTRIBUTE_ALIASES[String(field || '').toLowerCase()] || null;
}

function isValidRace(race) {
  return Object.keys(RACES).includes(race);
}

function isValidClass(characterClass) {
  return CLASSES.includes(characterClass);
}

function parseAttributeDistribution(input, availableValues) {
  const normalizedInput = String(input || '').trim();

  const numericListMatch = normalizedInput.match(/^\[?\s*(\d+\s*(?:,\s*\d+\s*){5})\]?$/);
  if (numericListMatch) {
    const values = numericListMatch[1].split(',').map((v) => Number(v.trim()));
    const attributes = {
      forca: values[0],
      destreza: values[1],
      constituicao: values[2],
      inteligencia: values[3],
      sabedoria: values[4],
      carisma: values[5]
    };

    const available = [...availableValues].sort((a, b) => a - b);
    const used = [...values].sort((a, b) => a - b);
    const sameMultiset = available.every((value, index) => value === used[index]);

    if (!sameMultiset) {
      return {
        isValid: false,
        error: `Você deve usar exatamente estes valores: [${availableValues.join(', ')}]`
      };
    }

    return {
      isValid: true,
      attributes
    };
  }

  const chunks = String(input || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (chunks.length !== ATTRIBUTE_KEYS.length) {
    return {
      isValid: false,
      error: 'Informe os 6 atributos separados por vírgula. Ex.: forca 15, destreza 14, ...'
    };
  }

  const attributes = {};

  for (const chunk of chunks) {
    const match = chunk.match(/^([\p{L}_]+)\s+(\d+)$/u);

    if (!match) {
      return {
        isValid: false,
        error: `Formato inválido em "${chunk}". Use "atributo valor".`
      };
    }

    const rawField = match[1];
    const value = Number(match[2]);
    const key = normalizeAttributeField(rawField);

    if (!key) {
      return {
        isValid: false,
        error: `Atributo inválido: ${rawField}`
      };
    }

    if (attributes[key] !== undefined) {
      return {
        isValid: false,
        error: `Atributo duplicado: ${rawField}`
      };
    }

    attributes[key] = value;
  }

  const missing = ATTRIBUTE_KEYS.filter((key) => attributes[key] === undefined);
  if (missing.length > 0) {
    return {
      isValid: false,
      error: `Faltam atributos: ${missing.join(', ')}`
    };
  }

  const available = [...availableValues].sort((a, b) => a - b);
  const used = Object.values(attributes).sort((a, b) => a - b);

  if (available.length !== used.length) {
    return {
      isValid: false,
      error: 'Quantidade de valores distribuídos não corresponde ao esperado.'
    };
  }

  const sameMultiset = available.every((value, index) => value === used[index]);
  if (!sameMultiset) {
    return {
      isValid: false,
      error: `Você deve usar exatamente estes valores: [${availableValues.join(', ')}]`
    };
  }

  return {
    isValid: true,
    attributes
  };
}

module.exports = {
  normalizeAttributeField,
  isValidRace,
  isValidClass,
  parseAttributeDistribution
};