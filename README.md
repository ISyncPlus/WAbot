# WhatsApp Group Bot

Simple WhatsApp group assistant built on top of [`@whiskeysockets/baileys`](https://github.com/WhiskeySockets/Baileys). It persists sessions using multi-file auth and supports a few starter commands for group chats.

## Requirements

- Node.js 18+ (recommended by Baileys)
- A phone number with WhatsApp access

## Installation

```powershell
cd "c:\Users\eezed\OneDrive\Desktop\Whatsapp Bot"
npm install
```

## Usage

```powershell
npm start
```

Scan the QR code with WhatsApp Web on your phone. Session data is stored under `auth/` so you do not need to re-scan unless you delete those files.

## Commands

| Command   | Description                                 |
| --------- | ------------------------------------------- |
| `!help`   | List the available commands                 |
| `!ping`   | Health check; bot replies with `Pong!`      |
| `!tagall` | Mention all group participants (admin only) |

## Notes

- `!tagall` validates that the command is run inside a group and that the sender is an admin before broadcasting mentions.
- The bot automatically attempts to reconnect whenever the socket is dropped for recoverable reasons and logs status updates via `pino`.

Made with 💙 by Ebube Ezedimbu
