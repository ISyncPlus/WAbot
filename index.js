'use strict';

import fs from 'fs';
import path from 'path';
import pino from 'pino';
import QRCode from 'qrcode';
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers
} from '@whiskeysockets/baileys';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const AUTH_FOLDER = path.join(__dirname, 'auth');

if (!fs.existsSync(AUTH_FOLDER)) {
  fs.mkdirSync(AUTH_FOLDER, { recursive: true });
}

const logger = pino({ level: 'info' });

// Replace placeholder IDs with the WhatsApp JIDs that should always have access
const normalizeJid = (jid = '') => jid.replace(/:\d+@/, '@');
const rawAllowedUsers = [
  '2348086803164@s.whatsapp.net'
];
const allowedUsers = rawAllowedUsers.map((jid) => normalizeJid(jid));

const commands = {
  '!help': 'List available commands',
  '!ping': 'Playful pong response',
  '!tagall': 'Mention all group participants (admin only)',
  '!tagahottie': 'Randomly mentions one of the preset hottie numbers',
  '!tagsmartasses': 'Mentions the preset smartass numbers',
  '!tagboys': 'Mentions the preset boys numbers'
};

const getTextFromMessage = (message) => {
  if (!message) return '';
  const msg = message.message || {};
  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    ''
  ).trim();
};

const isGroupJid = (jid = '') => jid.endsWith('@g.us');

const isAdmin = (participants = [], jid = '') => {
  const normalized = normalizeJid(jid);
  const participant = participants.find((p) => normalizeJid(p.id) === normalized);
  return participant?.admin === 'admin' || participant?.admin === 'superadmin';
};

const isAllowed = (senderJid, participants) => {
  if (!senderJid) return false;
  const normalized = normalizeJid(senderJid);
  if (allowedUsers.includes(normalized)) {
    return true;
  }
  if (participants) {
    return isAdmin(participants, normalized);
  }
  return false;
};

async function startBot() {
  try {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      logger,
      auth: state,
      browser: Browsers.windows('Chrome'),
      syncFullHistory: false
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        const qrPath = path.join(__dirname, 'qr.png');
        try {
          await QRCode.toFile(qrPath, qr, { width: 300 });
          console.log(`QR code saved as ${qrPath}. Open it and scan with WhatsApp.`);
        } catch (error) {
          logger.error({ error }, 'failed to save QR code image');
        }
      }

      logger.info({ connection }, 'connection update');

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        logger.warn({ statusCode, shouldReconnect }, 'connection closed');
        if (shouldReconnect) {
          startBot().catch((error) => logger.error({ error }, 'failed to restart bot'));
        } else {
          logger.error('Connection closed and not reconnecting (logged out). Delete auth files to re-authenticate.');
        }
      } else if (connection === 'open') {
        logger.info('WhatsApp connection established');
      }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
      if (!messages || !messages.length) return;
      const msg = messages[0];
      if (!msg.message /* || msg.key.fromMe */) return;

      const body = getTextFromMessage(msg);
      if (!body.startsWith('!')) return;

      const [rawCommand, ...args] = body.trim().split(/\s+/);
      const command = rawCommand.toLowerCase();
      const remoteJid = msg.key.remoteJid;

      const senderJidRaw =
        msg.key.participant ||
        msg.participant ||
        msg.key.remoteJid;

      const senderJid = msg.key.fromMe ? sock.user?.id : senderJidRaw;

      let metadata = null;
      let participants = null;
      if (isGroupJid(remoteJid)) {
        try {
          metadata = await sock.groupMetadata(remoteJid);
          participants = metadata.participants;
        } catch (error) {
          logger.error({ error }, 'failed to fetch group metadata');
        }
      }

      const reply = (text, extra = {}) =>
        sock.sendMessage(remoteJid, { text, ...extra }, { quoted: msg }).catch((error) =>
          logger.error({ error }, 'failed to send reply')
        );

      if (!isAllowed(senderJid, participants)) {
        await reply('You do not have permission to use this command.');
        return;
      }

      try {
        if (command === '!ping') {
          await reply('your papa na pong');
          return;
        }

        if (command === '!tagahottie') {
        // Replace these placeholders with actual WhatsApp IDs
        const numbers = [
        '2349069162453@s.whatsapp.net',
        '2349060981704@s.whatsapp.net',
        '2347063564867@s.whatsapp.net',
        '2347066446517@s.whatsapp.net',
        '2349046646223@s.whatsapp.net',
        '2349043292758@s.whatsapp.net'
        ];

        // Pick one at random
        const randomNumber = numbers[Math.floor(Math.random() * numbers.length)];

        // Send message mentioning that number
        await sock.sendMessage(remoteJid, {
            text: `Hiii @${randomNumber.split('@')[0]}`,
            mentions: [randomNumber]
        }, { quoted: msg });

        return;
        }

        if (command === '!tagsmartasses') {
          // Replace these placeholders with actual WhatsApp IDs
          const specialNumbers = [
          'number1@s.whatsapp.net',
          'number2@s.whatsapp.net',
          'number3@s.whatsapp.net'
          // add more if needed
          ];

          // Create the mention lines
          const mentionLines = specialNumbers.map((num, index) => `${index + 1}. @${num.split('@')[0]}`);

          // Send the message mentioning all of them
          await sock.sendMessage(remoteJid, {
              text: `Tagging Smartasses:\n\n${mentionLines.join('\n')}`,
              mentions: specialNumbers
          }, { quoted: msg });

          return;
        }
        if (command === '!tagboys') {
          const specialNumbers = [
          '2349069162453@s.whatsapp.net',
          '2349060981704@s.whatsapp.net',
          '2347063564867@s.whatsapp.net',
          '2347066446517@s.whatsapp.net',
          '2349046646223@s.whatsapp.net',
          '2349043292758@s.whatsapp.net'
          ];

          // Create the mention lines
          const mentionLines = specialNumbers.map((num, index) => `${index + 1}. @${num.split('@')[0]}`);

          // Send the message mentioning all of them
          await sock.sendMessage(remoteJid, {
              text: `Hi babes\n${mentionLines.join('\n')}`,
              mentions: specialNumbers
          }, { quoted: msg });

          return;
        }

        if (command === '!help') {
          const helpText = Object.entries(commands)
            .map(([cmd, desc]) => `${cmd} - ${desc}`)
            .join('\n');
          await reply(`Available commands:\n${helpText}`);
          return;
        }

        if (command === '!tagall') {
          if (!isGroupJid(remoteJid)) {
            await reply('This command only works in group chats.');
            return;
          }

          if (!metadata) {
            metadata = await sock.groupMetadata(remoteJid);
          }
          if (!isAdmin(metadata.participants, senderJid)) {
            await reply('Only admins can use this command baby');
            return;
          }

          const mentions = metadata.participants.map((p) => p.id);
          const mentionLines = metadata.participants.map((p, index) => `${index + 1}. @${p.id.split('@')[0]}`);
          const text = `Group ping requested by @${(senderJid || '').split('@')[0]}:\n\n${mentionLines.join('\n')}`;

          await sock.sendMessage(
            remoteJid,
            {
              text,
              mentions
            },
            { quoted: msg }
          );
          return;
        }
      } catch (error) {
        logger.error({ error }, 'command handler error');
        await reply('Something went wrong while executing that command.');
      }
    });

    return sock;
  } catch (error) {
    logger.error({ error }, 'fatal bot error');
    setTimeout(startBot, 5000);
  }
}

startBot().catch((error) => logger.error({ error }, 'bot startup failure'));

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'unhandled promise rejection');
});

process.on('uncaughtException', (error) => {
  logger.error({ error }, 'uncaught exception');
});
