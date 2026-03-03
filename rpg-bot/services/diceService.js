function parseExpression(expression) {
  const cleaned = String(expression || '').replace(/\s+/g, '').toLowerCase();
  const regex = /^(\d*)d(\d+)(?:(kh|kl|dh|dl)(\d*))?([+-]\d+)?$/i;
  const match = cleaned.match(regex);

  if (!match) {
    throw new Error('Expressão inválida. Exemplo: 2d20kh1, 4d6dl1, 1d8+3');
  }

  const diceCount = Number(match[1] || 1);
  const sides = Number(match[2]);
  const operation = match[3] || null;
  const operationValue = Number(match[4] || 1);
  const modifier = Number(match[5] || 0);

  if (diceCount < 1 || diceCount > 100) {
    throw new Error('Quantidade de dados deve estar entre 1 e 100.');
  }

  if (sides < 2 || sides > 1000) {
    throw new Error('Faces do dado devem estar entre 2 e 1000.');
  }

  if (operation && (operationValue < 1 || operationValue > diceCount)) {
    throw new Error('Valor de keep/drop inválido para a quantidade de dados.');
  }

  return {
    expression: cleaned,
    diceCount,
    sides,
    operation,
    operationValue,
    modifier
  };
}

function rollDie(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

function applyKeepDrop(rolls, operation, value) {
  if (!operation) {
    return [...rolls];
  }

  const indexed = rolls.map((roll, index) => ({ roll, index }));
  const ascending = [...indexed].sort((a, b) => a.roll - b.roll);
  const descending = [...indexed].sort((a, b) => b.roll - a.roll);

  let selectedIndexes = [];

  if (operation === 'kh') {
    selectedIndexes = descending.slice(0, value).map((item) => item.index);
  } else if (operation === 'kl') {
    selectedIndexes = ascending.slice(0, value).map((item) => item.index);
  } else if (operation === 'dh') {
    selectedIndexes = ascending.slice(0, rolls.length - value).map((item) => item.index);
  } else if (operation === 'dl') {
    selectedIndexes = descending.slice(0, rolls.length - value).map((item) => item.index);
  }

  return rolls.filter((_, index) => selectedIndexes.includes(index));
}

function rollExpression(expression) {
  const parsed = parseExpression(expression);
  const rolls = Array.from({ length: parsed.diceCount }, () => rollDie(parsed.sides));
  const selectedRolls = applyKeepDrop(rolls, parsed.operation, parsed.operationValue);
  const subtotal = selectedRolls.reduce((sum, value) => sum + value, 0);
  const total = subtotal + parsed.modifier;

  return {
    ...parsed,
    rolls,
    selectedRolls,
    subtotal,
    total,
    breakdown: buildBreakdown({
      expression: parsed.expression,
      rolls,
      selectedRolls,
      subtotal,
      modifier: parsed.modifier,
      total
    })
  };
}

function buildBreakdown({ expression, rolls, selectedRolls, subtotal, modifier, total }) {
  const modifierText = modifier >= 0 ? `+${modifier}` : `${modifier}`;

  return [
    `Expressão: ${expression}`,
    `Rolagens: [${rolls.join(', ')}]`,
    `Selecionados: [${selectedRolls.join(', ')}]`,
    `Subtotal: ${subtotal}`,
    `Modificador: ${modifierText}`,
    `Total: ${total}`
  ].join('\n');
}

function rollAttributeScore() {
  return rollExpression('4d6dl1').subtotal;
}

module.exports = {
  parseExpression,
  rollExpression,
  rollAttributeScore
};