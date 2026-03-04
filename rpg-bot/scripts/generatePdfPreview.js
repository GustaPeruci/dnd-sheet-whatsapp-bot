const { processUserInput } = require('../services/botService');
const { getCharacterByUser, updateCharacter } = require('../services/storageService');
const { calculateDerived, createRandomCharacter } = require('../services/characterService');

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((item) => item.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : fallback;
}

async function run() {
  const existingMode = process.argv.includes('--existing');
  const userId = getArg('user', 'preview-user@c.us');
  const fullMode = process.argv.includes('--full');

  if (!existingMode && !fullMode) {
    await processUserInput(userId, '!criar random');
  }

  if (fullMode) {
    const base = createRandomCharacter();
    const sample = calculateDerived({
      ...base,
      nome: 'Belnor',
      jogador: 'Gustavo',
      xp: '3.250',
      nivel: 3,
      antecedentes: 'Soldado',
      alinhamento: 'Leal e Mau',
      inspiracao: '1',
      deslocamento: '9m',
      hpTemporario: '4',
      dadoVida: base.classe === 'Guerreiro' ? 10 : base.classe === 'Ladino' ? 8 : base.classe === 'Mago' ? 6 : 8,
      dadosVidaTotal: '3d8',
      dadosVidaUsados: '1d8',
      tracosPersonalidade: 'Calmo sob pressão\nSempre atento',
      ideais: 'Disciplina\nOrdem',
      ligacoes: 'Companheiros de batalha',
      defeitos: 'Desconfiado',
      ataquesMagias: ['Adaga +5 (1d4+3)', 'Arco Curto +5 (1d6+3)'],
      idiomasProficiencias: ['Comum', 'Anão', 'Ferramentas de ladrão'],
      caracteristicasHabilidades: 'Ataque furtivo 2d6\nPercepção aguçada',
      aparencia: 'Cicatriz no rosto\nArmadura de couro escura',
      aliadosOrganizacoes: 'Guilda dos Mercadores',
      historiaPersonagem: 'Veterano de guerra em busca de redenção.',
      outrasCaracteristicas: 'Senso tático e liderança.',
      tesouro: '45 PO, 120 PP, anel de prata',
      detalhes: {
        idade: '28',
        altura: '1,78m',
        peso: '80kg',
        olhos: 'Castanhos',
        pele: 'Morena',
        cabelos: 'Pretos',
        simboloNome: 'Companhia do Corvo'
      },
      conjuracao: {
        classeConjurador: base.classe,
        habilidadeChave: 'INT',
        cdMagia: '13',
        bonusAtaque: '+5'
      },
      magiasPorNivel: {
        truques: ['Raio de Gelo', 'Mãos Mágicas'],
        nivel1: ['Míssil Mágico', 'Armadura Arcana'],
        nivel2: ['Invisibilidade'],
        nivel3: ['Bola de Fogo'],
        nivel4: ['Porta Dimensional'],
        nivel5: ['Mão de Bigby'],
        nivel6: ['Desintegrar'],
        nivel7: ['Teleportar'],
        nivel8: ['Labirinto'],
        nivel9: ['Desejo']
      },
      pericias: ['Furtividade', 'Percepção', 'Investigação'],
      equipamentos: ['Capa', 'Kit de ladrão', 'Poção de cura'],
      magias: ['Míssil Mágico', 'Escudo', 'Bola de Fogo']
    });

    await updateCharacter(userId, sample);
  }

  if (existingMode) {
    const existingCharacter = await getCharacterByUser(userId);
    if (!existingCharacter) {
      throw new Error('Não existe ficha para esse usuário. Use npm run pdf:preview ou --full primeiro.');
    }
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
  console.log('Dica: para gerar com dados completos de calibração, use: npm run pdf:preview -- --full');
}

run().catch((error) => {
  console.error('Falha ao gerar preview do PDF:', error.message);
  process.exit(1);
});
