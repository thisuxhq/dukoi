<script lang="ts">
import Code from '#lib/components/docs/Code.svelte'
import FileList from '#lib/components/docs/FileList.svelte'
import Note from '#lib/components/docs/Note.svelte'
import Section from '#lib/components/docs/Section.svelte'
import TemplatePage from '#lib/components/docs/TemplatePage.svelte'
import Terminal from '#lib/components/docs/Terminal.svelte'

const change = `{
  name: 'count_messages',
  description: 'Count the messages in a chat since a date',
  annotations: READS,
  inputSchema: input({ chat_jid: text(CHAT), after: text('ISO 8601 date') }, ['chat_jid', 'after']),
  run: (a) => findMessages({ chat: a.chat_jid, after: time(a.after), limit: 10000, offset: 0 }).length,
},`
</script>

<TemplatePage
  id="whatsapp-mcp"
  lead="Ask your AI assistant what you missed in a group, find that address someone sent, or have it write back. Your messages are kept on your phone."
>
  <Section id="link-whatsapp" title="Link WhatsApp">
    <p>Open the app’s Wi-Fi address and it shows a code. On the phone that has WhatsApp, go to <strong>Settings → Linked devices → Link a device</strong> and scan it. Your recent chats arrive over the next few minutes.</p>
    <p>The code only shows on Wi-Fi, never on a public URL. To unlink, remove the device in the same place in WhatsApp.</p>
  </Section>

  <Section id="connect" title="Connect your assistant">
    <p>Assistants sign in over https, so give the app a <a href="/docs/public-urls">public URL</a>:</p>
    <Terminal command="dukoi expose whatsapp-mcp" />
    <p>Then connect Claude Code to that URL, plus <code>/mcp</code>:</p>
    <Terminal command="claude mcp add --transport http whatsapp https://<public URL>/mcp" />
    <p>For Claude.ai, the Claude app or another assistant, add a custom connector with the same URL. The first time, it opens a page that asks for a 6-digit code, which is in the app’s log:</p>
    <Terminal command="dukoi logs whatsapp-mcp" output="Sign-in code for Claude: 482913. Type it on the page that asked. It works for 10 minutes." />
    <Note title="Leave out --auth">
      This app signs assistants in itself, with OAuth. <code>dukoi expose --auth</code> would put a page in front that Claude.ai can’t get past.
    </Note>
  </Section>

  <Section id="know-first" title="Know this first">
    <p>It isn’t an official WhatsApp app. It links like WhatsApp Web, through <a href="https://github.com/WhiskeySockets/Baileys">Baileys</a>. WhatsApp can block accounts that use unofficial apps, above all ones that send in bulk, so don’t use it for that.</p>
    <Note title="Messages can carry tricks" tone="warning">
      Someone could send you text written to fool your assistant into sharing your chats. Keep your assistant asking before it sends, or delete the send tools.
    </Note>
  </Section>

  <Section id="make-it-yours" title="Make it yours">
    <p>You only need to touch one file.</p>
    <FileList
      files={[
        { name: 'tools.js', about: 'The tools. Edit this one.', edit: true },
        { name: 'whatsapp.js', about: 'The link to WhatsApp. No need to touch it.' },
        { name: 'store.js', about: 'Your messages, in SQLite' },
        { name: 'server.js', about: 'The page, and MCP over HTTP' },
        { name: 'auth.js', about: 'Sign-in for assistants' },
        { name: 'public/index.html', about: 'The page with the code' },
        { name: 'package.json', about: 'Its name and packages' },
        { name: 'README.md', about: 'How to run it, in five minutes' },
      ]}
    />
    <p>Delete <code>send_message</code> and <code>send_file</code> from <code>tools.js</code> and your assistant can only read. Or add a tool:</p>
    <Code code={change} />
    <p>Then deploy again. Your assistant sees the change the next time it connects.</p>
    <Terminal command="dukoi deploy" />
    <p>The idea and most of the tools come from <a href="https://github.com/lharries/whatsapp-mcp">lharries/whatsapp-mcp</a>, rewritten for Node so it runs on a phone.</p>
  </Section>
</TemplatePage>
