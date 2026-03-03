const fs = require('fs/promises');
const path = require('path');
const { DATA_FILE } = require('../config');

async function ensureDataFile() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, '{}', 'utf-8');
  }
}

async function loadCharacters() {
  await ensureDataFile();

  try {
    const content = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(content || '{}');
  } catch {
    return {};
  }
}

async function saveCharacters(characters) {
  await ensureDataFile();
  await fs.writeFile(DATA_FILE, JSON.stringify(characters, null, 2), 'utf-8');
}

async function getCharacterByUser(userId) {
  const characters = await loadCharacters();
  return characters[userId] || null;
}

async function updateCharacter(userId, character) {
  const characters = await loadCharacters();
  characters[userId] = character;
  await saveCharacters(characters);
  return character;
}

async function deleteCharacter(userId) {
  const characters = await loadCharacters();
  const exists = Boolean(characters[userId]);

  if (exists) {
    delete characters[userId];
    await saveCharacters(characters);
  }

  return exists;
}

module.exports = {
  loadCharacters,
  saveCharacters,
  getCharacterByUser,
  updateCharacter,
  deleteCharacter
};