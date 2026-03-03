const fs = require('fs/promises');
const path = require('path');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const { v4: uuidv4 } = require('uuid');
const { TEMPLATE_PDF, TEMP_DIR } = require('../config');

function safeSetText(form, fieldName, value) {
  try {
    const field = form.getTextField(fieldName);
    field.setText(String(value ?? ''));
  } catch {
  }
}

function signed(value) {
  const number = Number(value) || 0;
  return number >= 0 ? `+${number}` : `${number}`;
}

function passivePerception(character) {
  return 10 + (character.modificadores?.sabedoria || 0);
}

function defaultSpeedByRace(race) {
  if (race === 'Anão') {
    return '7,5m';
  }
  return '9m';
}

function drawText(page, font, text, x, y, size = 10, maxWidth) {
  page.drawText(String(text ?? ''), {
    x,
    y,
    size,
    font,
    maxWidth,
    color: rgb(0, 0, 0)
  });
}

function fillByCoordinates(pdfDoc, character) {
  const pages = pdfDoc.getPages();
  if (!pages.length) {
    return;
  }

  return pdfDoc.embedFont(StandardFonts.Helvetica).then((font) => {
    const page1 = pages[0];
    const page2 = pages[1];
    const page3 = pages[2];

    const attrs = character.atributos;
    const mods = character.modificadores;

    drawText(page1, font, character.nome, 40, 701, 10, 210);
    drawText(page1, font, `${character.classe} ${character.nivel}`, 274, 721, 9, 98);
    drawText(page1, font, character.antecedentes || '', 382, 721, 9, 92);
    drawText(page1, font, character.raca, 274, 697, 10, 98);
    drawText(page1, font, character.alinhamento || 'Neutro', 382, 697, 10, 92);

    drawText(page1, font, attrs.forca, 45, 607, 16);
    drawText(page1, font, attrs.destreza, 45, 520, 16);
    drawText(page1, font, attrs.constituicao, 45, 433, 16);
    drawText(page1, font, attrs.inteligencia, 45, 346, 16);
    drawText(page1, font, attrs.sabedoria, 45, 259, 16);
    drawText(page1, font, attrs.carisma, 45, 172, 16);

    drawText(page1, font, signed(mods.forca), 51, 580, 12);
    drawText(page1, font, signed(mods.destreza), 51, 493, 12);
    drawText(page1, font, signed(mods.constituicao), 51, 406, 12);
    drawText(page1, font, signed(mods.inteligencia), 51, 319, 12);
    drawText(page1, font, signed(mods.sabedoria), 51, 232, 12);
    drawText(page1, font, signed(mods.carisma), 51, 145, 12);
  });
}

async function fillByForm(pdfDoc, character) {
  const form = pdfDoc.getForm();

  safeSetText(form, 'CharacterName', character.nome);
  safeSetText(form, 'ClassLevel', `${character.classe} ${character.nivel}`);
  safeSetText(form, 'Strength', character.atributos.forca);
  safeSetText(form, 'Dexterity', character.atributos.destreza);
  safeSetText(form, 'Constitution', character.atributos.constituicao);
  safeSetText(form, 'Intelligence', character.atributos.inteligencia);
  safeSetText(form, 'Wisdom', character.atributos.sabedoria);
  safeSetText(form, 'Charisma', character.atributos.carisma);
  safeSetText(form, 'HP', character.hp.max);
  safeSetText(form, 'ProficiencyBonus', `+${character.proficiencia}`);

  form.flatten();
}

async function generateCharacterPdf(character, userId) {
  try {
    await fs.access(TEMPLATE_PDF);
  } catch {
    throw new Error('Template PDF não encontrado em templates/ficha-de-personagem-dd-5e.pdf');
  }

  await fs.mkdir(TEMP_DIR, { recursive: true });

  const templateBytes = await fs.readFile(TEMPLATE_PDF);
  const pdfDoc = await PDFDocument.load(templateBytes);
  const form = pdfDoc.getForm();
  const fields = form.getFields();

  if (fields.length > 0) {
    await fillByForm(pdfDoc, character);
  } else {
    await fillByCoordinates(pdfDoc, character);
  }

  const safeUser = String(userId || 'user').replace(/[^a-zA-Z0-9_-]/g, '_');
  const outPath = path.join(TEMP_DIR, `sheet-${safeUser}-${uuidv4()}.pdf`);
  const finalBytes = await pdfDoc.save();
  await fs.writeFile(outPath, finalBytes);

  return outPath;
}

async function removeTempFile(filePath) {
  try {
    await fs.unlink(filePath);
  } catch {
  }
}

module.exports = {
  generateCharacterPdf,
  removeTempFile
};