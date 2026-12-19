# whatsapp-mcp

Let your AI assistant search your WhatsApp, catch you up on a group and send messages for you. It's an [MCP](https://modelcontextprotocol.io) server that runs on the phone, and your messages are kept there, in `DATA_DIR`. An assistant sees only what it asks for.

## Link WhatsApp

Open the app's Wi-Fi address. On the phone that has WhatsApp, go to **Settings → Linked devices → Link a device** and scan the code. Your recent chats arrive over the next few minutes.

The code only shows on Wi-Fi, never on the public URL. To unlink, remove the device in the same place in WhatsApp.

## Connect your assistant

Assistants sign in over https, so give the app a public URL:

```bash
dukoi expose whatsapp-mcp
```

Open the public URL: it shows the exact command. For Claude Code:

```bash
claude mcp add --transport http whatsapp https://<public URL>/mcp
```

For Claude.ai, the Claude app or another assistant, add a custom connector with the public URL and `/mcp` on the end. The first time, it opens a page that asks for a 6-digit code. The app writes the code to its log:

```bash
dukoi logs whatsapp-mcp
```

Don't add `--auth`: this app has its own sign-in.

## Make it yours

The tools are in `tools.js`. Add one, or delete `send_message` and `send_file` so your assistant can only read. Then run:

```bash
dukoi deploy
```

You don't need to touch the other files.

## Before you rely on it

- **Messages can carry tricks.** Someone could send you text written to fool your assistant into sharing your chats. Keep your assistant asking before it sends, or delete the send tools.
- **It isn't an official WhatsApp app.** It links like WhatsApp Web, through [Baileys](https://github.com/WhiskeySockets/Baileys). WhatsApp can block accounts that use unofficial apps, above all ones that send in bulk. Don't use it for that.
- **If it stops linking one day**, WhatsApp has probably changed something. Run `npm install baileys@latest`, then `dukoi deploy`.

The idea and most of the tools come from [lharries/whatsapp-mcp](https://github.com/lharries/whatsapp-mcp) (MIT), which needs Go and Python. This one is written for Node, so it runs on a phone.
