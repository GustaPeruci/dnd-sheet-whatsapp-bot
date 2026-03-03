const path = require('path');

const ATTRIBUTE_KEYS = ['forca', 'destreza', 'constituicao', 'inteligencia', 'sabedoria', 'carisma'];

const RACES = {
  Humano: { forca: 1, destreza: 1, constituicao: 1, inteligencia: 1, sabedoria: 1, carisma: 1 },
  Elfo: { destreza: 2 },
  'Anão': { constituicao: 2 },
  Halfling: { destreza: 2 }
};

const CLASSES = ['Guerreiro', 'Mago', 'Ladino', 'Clérigo'];

const HP_BY_CLASS = {
  Guerreiro: 10,
  Mago: 6,
  Ladino: 8,
  'Clérigo': 8
};

module.exports = {
  BOT_PREFIX: '!',
  ATTRIBUTE_KEYS,
  RACES,
  CLASSES,
  HP_BY_CLASS,
  STANDARD_ARRAY: [15, 14, 13, 12, 10, 8],
  ALIGNMENTS: [
    'Leal e Bom',
    'Neutro e Bom',
    'Caótico e Bom',
    'Leal e Neutro',
    'Neutro',
    'Caótico e Neutro',
    'Leal e Mau',
    'Neutro e Mau',
    'Caótico e Mau'
  ],
  DATA_FILE: path.join(__dirname, 'data', 'characters.json'),
  TEMPLATE_PDF: path.join(__dirname, 'templates', 'ficha-de-personagem-dd-5e.pdf'),
  TEMP_DIR: path.join(__dirname, 'temp')
};