# mcp-server

An [MCP](https://modelcontextprotocol.io) server your AI assistant can call, running on the phone all day. It comes with two tools, `save_note` and `list_notes`, so your assistant gets a memory that lives on your phone.

## Connect your assistant

Assistants sign in over https, and on Wi-Fi the phone only has plain http. So give the app a public URL first:

```bash
dukoi expose mcp-server
```

Open the public URL: it shows the exact command. For Claude Code:

```bash
claude mcp add --transport http dukoi https://<public URL>/mcp
```

For Claude.ai, the Claude app or another assistant, add a custom connector with the public URL and `/mcp` on the end. A custom domain (`--domain`) keeps the URL the same across restarts. Don't add `--auth`: this app has its own sign-in.

## Approve it

The first time an assistant connects, it opens a page that asks for a 6-digit code. The app writes the code to its log:

```bash
dukoi logs mcp-server
```

On the phone, open the app in Dukoi and look at its logs. Type the code and tap **Approve**. Only assistants you approve can call your tools. They stay signed in for 30 days after they last connect.

## Make it yours

Add a tool to the list in `tools.js`, then run:

```bash
dukoi deploy
```

You don’t need to touch `server.js` or `auth.js`.
