const { MessageMedia } = require('whatsapp-web.js');
const { processUserInput } = require('../services/botService');
const { removeTempFile } = require('../services/pdfService');

async function handleMessage(message) {
  const actions = await processUserInput(message.from, message.body);

  for (const action of actions) {
    if (action.type === 'text') {
      await message.reply(action.text);
      continue;
    }

    if (action.type === 'pdf') {
      try {
        const media = MessageMedia.fromFilePath(action.filePath);
        await message.reply(media, undefined, { sendMediaAsDocument: true });
      } finally {
        await removeTempFile(action.filePath);
      }
    }
  }
}

module.exports = {
  handleMessage
};