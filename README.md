# Trust Plane

[![A2A Trust Plane on Glama](https://glama.ai/mcp/connectors/io.github.The-825/a2a-trust-plane/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.The-825/a2a-trust-plane)
[![A2A Trust Plane on Serverdex](https://serverdex.io/brand/badge.svg)](https://serverdex.io/server/io-github-the-825-a2a-trust-plane?utm_source=badge)

Trust Plane keeps multi-agent work recoverable. When one AI agent stops mid-task, the next one picks up from the last valid checkpoint, under fresh and scoped permission, and you get a receipt that says what was actually checked.

- Website: https://trust.the825.co
- MCP endpoint: `https://trust.the825.co/mcp` (Streamable HTTP, bearer token)
- Agent Card: https://trust.the825.co/.well-known/agent-card.json
- Documentation: https://trust.the825.co/docs

This repository holds the public docs, an example client and a sample Agent Card. The service itself is hosted and closed source.

## What you can do today

| Plan | Price | What you get |
|---|---|---|
| Explore | Free, no card | 10 operations a month. Scan a public Agent Card or GitHub repo, and run sample proofs with fictional data, in the browser. |
| Builder | $19 a month | 500 operations a month, plus API and agent credentials for MCP, A2A and REST clients. Email support, replies within 2 business days. |

Sign in with Google at https://trust.the825.co to start.

**Not available yet:** running governed work against your own production agents. Accounts today run scans, assessments and synthetic proofs. Real-workflow execution needs separately configured permissions and is not self-serve.

## Connect an MCP client

You need a credential from your account page (Builder plan). Keep it in an environment variable, never in a file you commit.

Claude Code:

```bash
claude mcp add --transport http trust-plane https://trust.the825.co/mcp \
  --header "Authorization: Bearer $TRUST_PLANE_TOKEN"
```

Any client that takes a JSON config:

```json
{
  "mcpServers": {
    "trust-plane": {
      "type": "http",
      "url": "https://trust.the825.co/mcp",
      "headers": { "Authorization": "Bearer ${TRUST_PLANE_TOKEN}" }
    }
  }
}
```

Then call `tools/list` to see what your credential can use. More detail in [docs/mcp.md](docs/mcp.md).

## Example client

[`examples/first-proof.mjs`](examples/first-proof.mjs) compares two fictional product specifications and shows the request and the expected result. It needs Node.js 20 or later and has no dependencies.

```bash
node examples/first-proof.mjs          # preview only, no network request
TRUST_PLANE_TOKEN=... node examples/first-proof.mjs --run
```

The preview makes no network call. Running it needs a credential with the document comparison permission, which is provisioned separately, and it may use one operation.

## Sample Agent Card

[`examples/agent-card.example.json`](examples/agent-card.example.json) is a fictional A2A 1.0 Agent Card. Use it as a starting shape for your own card, then run the free scan on your published card to see what Trust Plane can and cannot verify from public information.

## Support

Email outreach@the825.co. Replies within 2 business days. Never send credentials or card details.

Trust Plane is a product of 825 Consulting. Terms: https://trust.the825.co/terms. Privacy: https://trust.the825.co/privacy.

## License

The docs and examples in this repository are MIT licensed; see [LICENSE](LICENSE). The hosted Trust Plane service is covered by its Terms, not this license.
