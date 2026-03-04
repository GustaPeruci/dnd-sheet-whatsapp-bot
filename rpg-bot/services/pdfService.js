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

function drawAt(page, font, value, config) {
  if (!page || !config) {
    return;
  }

  drawText(page, font, value, config.x, config.y, config.size, config.maxWidth);
}

function joinLines(values, separator = '\n') {
  if (!Array.isArray(values) || !values.length) {
    return '';
  }
  return values.filter(Boolean).join(separator);
}

const COORDS = {
  page1: {
    nome: { x: 50, y: 721, size: 10, maxWidth: 210 },
    classeNivel: { x: 274, y: 731, size: 9, maxWidth: 98 },
    antecedentes: { x: 382, y: 731, size: 9, maxWidth: 92 },
    nomeJogador: { x: 490, y: 731, size: 9, maxWidth: 90 },
    raca: { x: 274, y: 706, size: 10, maxWidth: 98 },
    tendencia: { x: 382, y: 706, size: 10, maxWidth: 92 },
    // xp: { x: 490, y: 706, size: 9, maxWidth: 90 },
    forca: { x: 49, y: 617, size: 16 },
    destreza: { x: 49, y: 547, size: 16 },
    constituicao: { x: 49, y: 477, size: 16 },
    inteligencia: { x: 49, y: 407, size: 16 },
    sabedoria: { x: 49, y: 337, size: 16 },
    carisma: { x: 49, y: 267, size: 16 },
    modForca: { x: 51, y: 595, size: 12 },
    modDestreza: { x: 51, y: 523, size: 12 },
    modConstituicao: { x: 51, y: 452, size: 12 },
    modInteligencia: { x: 51, y: 380, size: 12 },
    modSabedoria: { x: 51, y: 308, size: 12 },
    modCarisma: { x: 51, y: 238, size: 12 },
    // inspiracao: { x: 106, y: 621, size: 10 },
    bonusProficiencia: { x: 102, y: 613, size: 11 },
    classeArmadura: { x: 241, y: 630, size: 12 },
    iniciativa: { x: 293, y: 630, size: 11 },
    deslocamento: { x: 351, y: 630, size: 11 },
    hpTotal: { x: 226, y: 527, size: 11 },
    hpAtual: { x: 226, y: 470, size: 11 },
    hpTemporario: { x: 226, y: 419, size: 11 },
    dadosVidaTotal: { x: 204, y: 392, size: 9, maxWidth: 70 },
    dadosVidaUsados: { x: 205, y: 362, size: 9, maxWidth: 70 },
    tracos: { x: 413, y: 531, size: 8, maxWidth: 165 },
    ideais: { x: 413, y: 469, size: 8, maxWidth: 165 },
    ligacoes: { x: 413, y: 408, size: 8, maxWidth: 165 },
    defeitos: { x: 413, y: 347, size: 8, maxWidth: 165 },
    ataquesMagias: { x: 224, y: 286, size: 8, maxWidth: 140 },
    equipamentos: { x: 220, y: 77, size: 8, maxWidth: 145 },
    caracteristicasHabilidades: { x: 382, y: 77, size: 8, maxWidth: 197 },
    idiomasProficiencias: { x: 23, y: 77, size: 8, maxWidth: 176 },
    sabedoriaPassiva: { x: 82, y: 105, size: 10 }
  },
  page2: {
    nome: { x: 43, y: 699, size: 10, maxWidth: 210 },
    idade: { x: 295, y: 699, size: 9, maxWidth: 80 },
    altura: { x: 382, y: 699, size: 9, maxWidth: 95 },
    peso: { x: 490, y: 699, size: 9, maxWidth: 80 },
    olhos: { x: 295, y: 678, size: 9, maxWidth: 80 },
    pele: { x: 382, y: 678, size: 9, maxWidth: 95 },
    cabelos: { x: 490, y: 678, size: 9, maxWidth: 80 },
    aparencia: { x: 25, y: 443, size: 8, maxWidth: 170 },
    aliados: { x: 210, y: 443, size: 8, maxWidth: 375 },
    historia: { x: 25, y: 142, size: 8, maxWidth: 170 },
    outrasCaracteristicas: { x: 210, y: 280, size: 8, maxWidth: 375 },
    tesouro: { x: 210, y: 142, size: 8, maxWidth: 375 },
    simboloNome: { x: 458, y: 570, size: 8, maxWidth: 110 }
  },
  page3: {
    classeConjurador: { x: 43, y: 699, size: 10, maxWidth: 210 },
    habilidadeConjuracao: { x: 272, y: 698, size: 11, maxWidth: 80 },
    cdMagia: { x: 372, y: 698, size: 11, maxWidth: 80 },
    bonusAtaqueMagia: { x: 492, y: 698, size: 11, maxWidth: 80 },
    truques: { x: 36, y: 617, size: 8, maxWidth: 165 },
    nivel1: { x: 36, y: 531, size: 8, maxWidth: 165 },
    nivel2: { x: 36, y: 336, size: 8, maxWidth: 165 },
    nivel3: { x: 220, y: 617, size: 8, maxWidth: 165 },
    nivel4: { x: 220, y: 434, size: 8, maxWidth: 165 },
    nivel5: { x: 220, y: 247, size: 8, maxWidth: 165 },
    nivel6: { x: 404, y: 617, size: 8, maxWidth: 165 },
    nivel7: { x: 404, y: 501, size: 8, maxWidth: 165 },
    nivel8: { x: 404, y: 333, size: 8, maxWidth: 165 },
    nivel9: { x: 404, y: 164, size: 8, maxWidth: 165 }
  }
};

function fillByCoordinates(pdfDoc, character) {
  const pages = pdfDoc.getPages();
  if (!pages.length) {
    return;
  }

  return pdfDoc.embedFont(StandardFonts.Helvetica).then((font) => {
    const page1 = pages[0];
    const page2 = pages[1] || null;
    const page3 = pages[2] || null;

    const attrs = character.atributos;
    const mods = character.modificadores;
    const details = character.detalhes || {};
    const spellcasting = character.conjuracao || {};
    const spells = character.magiasPorNivel || {};

    drawAt(page1, font, character.nome, COORDS.page1.nome);
    drawAt(page1, font, `${character.classe} ${character.nivel}`, COORDS.page1.classeNivel);
    drawAt(page1, font, character.antecedentes || '', COORDS.page1.antecedentes);
    drawAt(page1, font, character.jogador || '', COORDS.page1.nomeJogador);
    drawAt(page1, font, character.raca, COORDS.page1.raca);
    drawAt(page1, font, character.alinhamento || 'Neutro', COORDS.page1.tendencia);
    drawAt(page1, font, character.xp || '', COORDS.page1.xp);

    drawAt(page1, font, attrs.forca, COORDS.page1.forca);
    drawAt(page1, font, attrs.destreza, COORDS.page1.destreza);
    drawAt(page1, font, attrs.constituicao, COORDS.page1.constituicao);
    drawAt(page1, font, attrs.inteligencia, COORDS.page1.inteligencia);
    drawAt(page1, font, attrs.sabedoria, COORDS.page1.sabedoria);
    drawAt(page1, font, attrs.carisma, COORDS.page1.carisma);

    drawAt(page1, font, signed(mods.forca), COORDS.page1.modForca);
    drawAt(page1, font, signed(mods.destreza), COORDS.page1.modDestreza);
    drawAt(page1, font, signed(mods.constituicao), COORDS.page1.modConstituicao);
    drawAt(page1, font, signed(mods.inteligencia), COORDS.page1.modInteligencia);
    drawAt(page1, font, signed(mods.sabedoria), COORDS.page1.modSabedoria);
    drawAt(page1, font, signed(mods.carisma), COORDS.page1.modCarisma);

    drawAt(page1, font, character.inspiracao || '', COORDS.page1.inspiracao);
    drawAt(page1, font, signed(character.proficiencia), COORDS.page1.bonusProficiencia);
    drawAt(page1, font, character.classeArmadura, COORDS.page1.classeArmadura);
    drawAt(page1, font, signed(mods.destreza), COORDS.page1.iniciativa);
    drawAt(page1, font, character.deslocamento || defaultSpeedByRace(character.raca), COORDS.page1.deslocamento);

    drawAt(page1, font, character.hp.max, COORDS.page1.hpTotal);
    drawAt(page1, font, character.hp.atual, COORDS.page1.hpAtual);
    drawAt(page1, font, character.hpTemporario || '', COORDS.page1.hpTemporario);
    drawAt(page1, font, character.dadosVidaTotal || `${character.nivel}d${character.dadoVida || ''}`, COORDS.page1.dadosVidaTotal);
    drawAt(page1, font, character.dadosVidaUsados || '', COORDS.page1.dadosVidaUsados);

    drawAt(page1, font, character.tracosPersonalidade || '', COORDS.page1.tracos);
    drawAt(page1, font, character.ideais || '', COORDS.page1.ideais);
    drawAt(page1, font, character.ligacoes || '', COORDS.page1.ligacoes);
    drawAt(page1, font, character.defeitos || '', COORDS.page1.defeitos);

    drawAt(page1, font, joinLines(character.ataquesMagias || character.magias || []), COORDS.page1.ataquesMagias);
    drawAt(page1, font, joinLines(character.equipamentos || []), COORDS.page1.equipamentos);
    drawAt(page1, font, character.caracteristicasHabilidades || '', COORDS.page1.caracteristicasHabilidades);
    drawAt(page1, font, joinLines(character.idiomasProficiencias || character.pericias || []), COORDS.page1.idiomasProficiencias);
    drawAt(page1, font, passivePerception(character), COORDS.page1.sabedoriaPassiva);

    drawAt(page2, font, character.nome, COORDS.page2.nome);
    drawAt(page2, font, details.idade || '', COORDS.page2.idade);
    drawAt(page2, font, details.altura || '', COORDS.page2.altura);
    drawAt(page2, font, details.peso || '', COORDS.page2.peso);
    drawAt(page2, font, details.olhos || '', COORDS.page2.olhos);
    drawAt(page2, font, details.pele || '', COORDS.page2.pele);
    drawAt(page2, font, details.cabelos || '', COORDS.page2.cabelos);
    drawAt(page2, font, character.aparencia || '', COORDS.page2.aparencia);
    drawAt(page2, font, character.aliadosOrganizacoes || '', COORDS.page2.aliados);
    drawAt(page2, font, character.historiaPersonagem || '', COORDS.page2.historia);
    drawAt(page2, font, character.outrasCaracteristicas || '', COORDS.page2.outrasCaracteristicas);
    drawAt(page2, font, character.tesouro || '', COORDS.page2.tesouro);
    drawAt(page2, font, details.simboloNome || '', COORDS.page2.simboloNome);

    drawAt(page3, font, spellcasting.classeConjurador || character.classe, COORDS.page3.classeConjurador);
    drawAt(page3, font, spellcasting.habilidadeChave || '', COORDS.page3.habilidadeConjuracao);
    drawAt(page3, font, spellcasting.cdMagia || '', COORDS.page3.cdMagia);
    drawAt(page3, font, spellcasting.bonusAtaque || '', COORDS.page3.bonusAtaqueMagia);

    drawAt(page3, font, joinLines(spells.truques || []), COORDS.page3.truques);
    drawAt(page3, font, joinLines(spells.nivel1 || []), COORDS.page3.nivel1);
    drawAt(page3, font, joinLines(spells.nivel2 || []), COORDS.page3.nivel2);
    drawAt(page3, font, joinLines(spells.nivel3 || []), COORDS.page3.nivel3);
    drawAt(page3, font, joinLines(spells.nivel4 || []), COORDS.page3.nivel4);
    drawAt(page3, font, joinLines(spells.nivel5 || []), COORDS.page3.nivel5);
    drawAt(page3, font, joinLines(spells.nivel6 || []), COORDS.page3.nivel6);
    drawAt(page3, font, joinLines(spells.nivel7 || []), COORDS.page3.nivel7);
    drawAt(page3, font, joinLines(spells.nivel8 || []), COORDS.page3.nivel8);
    drawAt(page3, font, joinLines(spells.nivel9 || []), COORDS.page3.nivel9);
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