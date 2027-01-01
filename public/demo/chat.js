// The page only shows messages. All quiz logic (questions, checking, scores) stays on the server.
const messages = document.getElementById('messages');
const quick = document.getElementById('quick');
const form = document.getElementById('form');
const input = document.getElementById('text');
const student = document.getElementById('student');
const statusText = document.getElementById('status');
const sendButton = form.querySelector('button');

// Adds one chat bubble. textContent (not innerHTML) means typed text can never run as code.
const addBubble = (text, type) => {
  const bubble = document.createElement('div');
  bubble.className = `bubble ${type}`;
  bubble.textContent = text;
  messages.append(bubble);
  messages.scrollTop = messages.scrollHeight;
};

// Shows tap buttons, for example ['Hi'] or ['A', 'B', 'C', 'D']
const showQuickReplies = (options) => {
  quick.replaceChildren(
    ...options.map((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option;
      button.addEventListener('click', () => send(option));
      return button;
    })
  );
};

const setBusy = (busy) => {
  statusText.textContent = busy ? 'typing...' : 'online';
  [sendButton, student, ...quick.children].forEach((element) => { element.disabled = busy; });
};

let busy = false;

const send = async (text) => {
  if (busy) return; // one message at a time
  busy = true;
  addBubble(text, 'me');
  setBusy(true);

  try {
    const response = await fetch('/demo/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: student.value, text }),
    });
    const body = await response.json();
    if (!body.success) throw new Error(body.error);

    addBubble(body.data.reply, 'bot');
    showQuickReplies(body.data.reply.includes('Reply with A, B, C or D') ? ['A', 'B', 'C', 'D'] : ['Hi']);
  } catch (err) {
    const offline = err instanceof TypeError; // fetch could not reach the server
    addBubble(offline ? 'Cannot reach the server. Is it running?' : err.message, 'error');
  } finally {
    busy = false;
    setBusy(false);
    input.focus();
  }
};

form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = '';
  send(text);
});

const startChat = () => {
  messages.replaceChildren();
  showQuickReplies(['Hi']);
  input.focus();
};

student.addEventListener('change', startChat);
startChat();
