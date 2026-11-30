# Connecting over MCP

Trust Plane speaks MCP over Streamable HTTP at `https://trust.the825.co/mcp`. Discovery (`initialize`, `ping` and `tools/list`) answers without a credential so clients and directories can see what is offered. Every tool call needs `Authorization: Bearer <token>`.

## Getting a token

1. Sign in with Google at https://trust.the825.co.
2. Upgrade to Builder from the account page.
3. Open "Optional: connect an agent" on the account page and create a credential.

The credential is shown once. The service keeps only its hash. If you lose it, create a new one and revoke the old one by ID from the same page. Revoking a credential does not cancel your subscription.

## What a credential can do

A credential is scoped to one account and one set of skills, the same on MCP, A2A and REST. Self-service credentials currently cover operating-profile assessments and synthetic proofs. Document comparison and gateway execution need separately provisioned permissions.

Call `tools/list` after connecting to see the exact tools your credential can use.

## Usage and limits

Each metered request uses one operation from your monthly allowance. Checking plan or billing status does not. At the limit, metered requests return HTTP 429 until the next month or an upgrade. Status codes: 401 means check the credential, 403 means check permission, 402 means check your plan, 429 means wait and check limits.

## What a receipt does and does not prove

A receipt records what was checked, with digests of the inputs and result. It does not certify that generated text is factually correct, and a synthetic proof does not verify your live production workflow.
