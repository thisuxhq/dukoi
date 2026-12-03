<script lang="ts">
import Browser from '#lib/components/docs/Browser.svelte'
import Code from '#lib/components/docs/Code.svelte'
import FileList from '#lib/components/docs/FileList.svelte'
import Note from '#lib/components/docs/Note.svelte'
import Section from '#lib/components/docs/Section.svelte'
import TemplatePage from '#lib/components/docs/TemplatePage.svelte'
import Terminal from '#lib/components/docs/Terminal.svelte'

const response = `{
  "name": "mcp-server",
  "mcp": "http://192.168.0.112:3002/mcp",
  "connect": "Assistants sign in over https. Run dukoi expose mcp-server, then: claude mcp add --transport http dukoi https://<public URL>/mcp",
  "sign_in": "Your assistant opens a page that asks for a code. It's in this app's log: dukoi logs mcp-server",
  "tools": ["save_note", "list_notes"]
}`

const change = `{
  name: 'roll_dice',
  description: 'Roll a dice with the given number of sides',
  inputSchema: { type: 'object', properties: { sides: { type: 'number' } } },
  run: ({ sides = 6 }) => \`You rolled \${1 + Math.floor(Math.random() * sides)}\`,
},`
</script>

<TemplatePage
  id="mcp-server"
  lead="A Model Context Protocol server with tools to save and list notes. Your AI assistant gets a memory that runs on your phone all day."
>
  <Section id="what-you-get" title="What you get">
    <p>MCP over HTTP at <code>/mcp</code>. Open the URL and it tells you its tools and how to connect. Notes are kept in <code>DATA_DIR</code>.</p>
    <Browser url="192.168.0.112:3002">
      <pre class="overflow-x-auto px-[22px] py-5 font-mono text-sm leading-6">{response}</pre>
    </Browser>
    <p>Assistants sign in over https, and on Wi-Fi the phone only has plain http. So give the app a <a href="/docs/public-urls">public URL</a> first:</p>
    <Terminal command="dukoi expose mcp-server" />
    <p>Then connect Claude Code to that URL, plus <code>/mcp</code>:</p>
    <Terminal command="claude mcp add --transport http dukoi https://<public URL>/mcp" />
    <p>For Claude.ai, the Claude app or another assistant, add a custom connector with the same URL.</p>
  </Section>

  <Section id="sign-in" title="Approve your assistant">
    <p>Only assistants you approve can call your tools. The first time one connects, it opens a page that asks for a 6-digit code. The app writes the code to its log:</p>
    <Terminal command="dukoi logs mcp-server" output="Sign-in code for Claude: 482913. Type it on the page that asked. It works for 10 minutes." />
    <p>On the phone, open the app in Dukoi and look at its logs. Type the code and tap <b>Approve</b>. The assistant stays signed in for 30 days after it last connects.</p>
    <Note title="Leave out --auth">
      This app signs assistants in itself, with OAuth. <code>dukoi expose --auth</code> would put a page in front that Claude.ai can’t get past.
    </Note>
  </Section>

  <Section id="make-it-yours" title="Make it yours">
    <p>Five files. You only need to touch one.</p>
    <FileList
      files={[
        { name: 'tools.js', about: 'The tools. Edit this one.', edit: true },
        { name: 'server.js', about: 'MCP over HTTP. No need to touch it.' },
        { name: 'auth.js', about: 'Sign-in for assistants. No need to touch it.' },
        { name: 'package.json', about: 'Its name and packages' },
        { name: 'README.md', about: 'How to run it, in five minutes' },
      ]}
    />
    <p>Add a tool to the list in <code>tools.js</code>:</p>
    <Code code={change} />
    <p>Then deploy again. Your assistant sees the new tool the next time it connects.</p>
    <Terminal command="dukoi deploy" />
  </Section>
</TemplatePage>
