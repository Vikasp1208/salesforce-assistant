# CloudGuide Salesforce Assistant

A local, single-user Salesforce chat assistant. It can answer general Salesforce
questions through a local Ollama model or an OpenAI-compatible hosted provider,
and optionally use records from a connected Salesforce org.

## Requirements

- Ruby 2.6 or newer with WEBrick available
- Ollama and a local model, or an API key for a hosted AI provider
- Optional: a Salesforce Connected App / External Client App for org access

## Run locally

1. Install Ollama from <https://ollama.com/download>.
   On this Mac (macOS 13), the current desktop app requires macOS 14, but the
   bundled CLI works. Start its local service in a separate terminal:

   ```sh
   ~/Applications/Ollama.app/Contents/Resources/ollama serve
   ```

2. Download a local model:

   ```sh
   ~/Applications/Ollama.app/Contents/Resources/ollama pull qwen2.5:3b
   ```

3. Keep the local defaults in `.env`, or set `OPENAI_API_KEY`, `OPENAI_MODEL`,
   and `OPENAI_BASE_URL` for a hosted OpenAI-compatible provider.
4. Optionally add the Salesforce OAuth client ID and secret.
5. Start the server:

   ```sh
   ruby server.rb
   ```

6. Open <http://127.0.0.1:3000>.

Local Ollama requests stay on this computer and require no API key. This Mac has
an Intel CPU, so model replies may be slower than on Apple Silicon.

The app binds to localhost and keeps OAuth tokens in server memory for the life
of the process. Restarting the server disconnects Salesforce. Do not expose this
development server directly to the internet.

## Salesforce OAuth setup

Configure an OAuth app in Salesforce with the callback URL:

```text
http://127.0.0.1:3000/auth/salesforce/callback
```

Enable the `api` and `refresh_token` OAuth scopes. Use
`https://test.salesforce.com` as `SALESFORCE_LOGIN_URL` for a sandbox. The app
uses the logged-in Salesforce user's permissions and only performs SOQL reads.

## Org data and privacy

Org access is optional and read-only. The **Use my org data** switch is off by
default; turn it on for an individual message to allow the assistant to query up
to 20 records and send the relevant result to the configured AI provider. The
app does not persist chat history or Salesforce tokens to disk. Treat the AI
provider as a recipient of any messages and org records you include.

This starter is intended for local use. A shared or production deployment needs
user authentication, HTTPS, secure persistent token storage, rate limiting,
and an organization-approved AI data handling configuration.
