const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({
    logger: pino({ level: 'silent' }),
    auth: state,
    printQRInTerminal: false,
    browser: ['SUDESH-MD', 'Chrome', '1.0']
  });

  sock.ev.on('creds.update', saveCreds);

  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const number = process.env.PHONE_NUMBER || '94764438194';
        const code = await sock.requestPairingCode(number);
        console.log('=== PAIRING CODE: ' + code + ' ===');
      } catch (e) {
        console.log('Pairing Error:', e.message);
      }
    }, 4000);
  }

  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'open') console.log('✅ SUDESH-MD Connected!');
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) start();
    }
  });

  sock.ev.on('messages.upsert', async (m) => {
    const msg = m.messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    const from = msg.key.remoteJid;
    if (text === '.menu' || text === '.ping' || text === '.alive') {
      await sock.sendMessage(from, { text: '🔥 *SUDESH-MD* Online!\n\n.menu - Menu\n.ping - Ping\n\nMade by Sudesh' });
    }
  });
}
start();
