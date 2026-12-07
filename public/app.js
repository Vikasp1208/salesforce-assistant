const chatFeed = document.querySelector('#chat-feed');
const welcome = document.querySelector('#welcome');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#message-input');
const sendButton = document.querySelector('#send-button');
const orgToggle = document.querySelector('#org-context-toggle');
const orgHelp = document.querySelector('#org-context-help');
const connectionCopy = document.querySelector('#connection-copy');
const connectionDot = document.querySelector('#connection-dot');
const connectButton = document.querySelector('#connect-button');
const disconnectButton = document.querySelector('#disconnect-button');

let messages = [];
let busy = false;

function addMessage(role, content, options = {}) {
  const row = document.createElement('div');
  row.className = `message ${role}${options.error ? ' error' : ''}${options.loading ? ' loading' : ''}`;

  if (role !== 'user') {
    const mark = document.createElement('span');
    mark.className = 'message-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = options.loading ? '·' : 'S';
    row.append(mark);
  }

  const text = document.createElement('div');
  text.className = 'message-content';
  text.textContent = content;
  row.append(text);
  chatFeed.append(row);
  row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  return row;
}

function setBusy(value) {
  busy = value;
  sendButton.disabled = value;
  input.disabled = value;
}

async function refreshStatus() {
  try {
    const response = await fetch('/api/status');
    const status = await response.json();
    const callbackError = new URLSearchParams(window.location.search).get('salesforce_error');
    if (callbackError) {
      connectionCopy.textContent = callbackError;
      window.history.replaceState(null, '', '/');
    } else if (!status.ai_configured) {
      connectionCopy.textContent = 'Configure local Ollama or an AI provider in .env to start chatting.';
    } else if (status.salesforce_connected) {
      connectionCopy.textContent = 'Connected. Org data is read-only.';
    } else if (status.salesforce_configured) {
      connectionCopy.textContent = 'Connect your org for optional, org-specific answers.';
    } else {
      connectionCopy.textContent = 'General Salesforce answers are available. Configure OAuth for org data.';
    }

    connectionDot.classList.toggle('connected', status.salesforce_connected);
    connectButton.classList.toggle('hidden', !status.salesforce_configured || status.salesforce_connected);
    disconnectButton.classList.toggle('hidden', !status.salesforce_connected);
    orgToggle.disabled = !status.salesforce_connected;
    orgToggle.checked = false;
    orgHelp.textContent = status.salesforce_connected
      ? 'Org records will be sent to your AI provider for this message'
      : 'Connect Salesforce to enable';
  } catch {
    connectionCopy.textContent = 'Could not load connection status.';
  }
}

async function sendMessage(message) {
  const question = message.trim();
  if (!question || busy) return;

  welcome.classList.add('hidden');
  messages.push({ role: 'user', content: question });
  addMessage('user', question);
  input.value = '';
  input.style.height = 'auto';
  setBusy(true);
  const loading = addMessage('assistant', 'Thinking…', { loading: true });

  try {
    const history = messages.slice(0, -1).slice(-10);
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: question,
        history,
        include_org_data: orgToggle.checked
      })
    });
    const result = await response.json();
    loading.remove();
    if (!response.ok) throw new Error(result.error || 'The assistant could not answer that.');
    messages.push({ role: 'assistant', content: result.answer });
    addMessage('assistant', result.answer);
  } catch (error) {
    loading.remove();
    addMessage('assistant', error.message || 'The assistant could not answer that.', { error: true });
  } finally {
    setBusy(false);
    input.focus();
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  sendMessage(input.value);
});

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
});

input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

document.querySelectorAll('.suggestion').forEach(button => {
  button.addEventListener('click', () => sendMessage(button.textContent));
});

document.querySelector('#new-chat-button').addEventListener('click', () => {
  messages = [];
  chatFeed.querySelectorAll('.message').forEach(message => message.remove());
  welcome.classList.remove('hidden');
  orgToggle.checked = false;
  input.focus();
});

disconnectButton.addEventListener('click', async () => {
  disconnectButton.disabled = true;
  try {
    const response = await fetch('/auth/salesforce/disconnect', { method: 'POST' });
    if (!response.ok) throw new Error('Could not disconnect Salesforce.');
    orgToggle.checked = false;
    await refreshStatus();
  } catch (error) {
    addMessage('assistant', error.message, { error: true });
  } finally {
    disconnectButton.disabled = false;
  }
});

orgToggle.addEventListener('change', () => {
  orgHelp.textContent = orgToggle.checked
    ? 'Org records will be sent to your AI provider for this message'
    : 'No org records will be included in this message';
});

refreshStatus();
