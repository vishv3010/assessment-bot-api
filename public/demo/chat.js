// The page only shows messages. All quiz logic (questions, checking, scores) stays on the server.
const messages = document.getElementById('messages');
const form = document.getElementById('form');
const input = document.getElementById('text');
const student = document.getElementById('student');
const statusText = document.getElementById('status');
const sendButton = form.querySelector('button');

// "?embed" is added by the split-screen page (/show)
const embedded = new URLSearchParams(window.location.search).has('embed');
document.documentElement.classList.toggle('embed', embedded);

let busy = false; // true while waiting for the server, so only one message goes out at a time

// ---------- Drawing the chat ----------

const scrollToEnd = () => { messages.scrollTop = messages.scrollHeight; };

// Adds one bubble. textContent (not innerHTML) means typed text can never run as code.
const addBubble = (text, type) => {
  const bubble = document.createElement('div');
  bubble.className = `bubble ${type}`;
  bubble.textContent = text;
  messages.append(bubble);
  scrollToEnd();
};

const addTyping = () => {
  const dots = document.createElement('div');
  dots.className = 'bubble bot typing';
  dots.append(...[1, 2, 3].map(() => document.createElement('i')));
  messages.append(dots);
  scrollToEnd();
  return dots;
};

// Adds tap buttons, for example [{ letter: 'A', label: '1/6' }, ...]
const addOptions = (options) => {
  const list = document.createElement('div');
  list.className = 'options';
  options.forEach(({ letter, label }) => {
    const button = document.createElement('button');
    button.type = 'button';
    if (!letter) button.className = 'start';
    if (letter) {
      const mark = document.createElement('b');
      mark.textContent = letter;
      button.append(mark);
    }
    button.append(label);
    button.addEventListener('click', () => send(letter || label));
    button.dataset.value = letter || label;
    list.append(button);
  });
  messages.append(list);
  scrollToEnd();
};

// Old choices stay visible but can't be tapped again. The "Hi" button just disappears.
const closeOptions = (answer) => {
  messages.querySelectorAll('.start').forEach((button) => button.parentElement.remove());
  messages.querySelectorAll('.options button:enabled').forEach((button) => {
    button.disabled = true;
    button.classList.toggle('chosen', button.dataset.value === answer.toUpperCase());
  });
};

// The server sends plain text, as it would to any chat app.
// Each paragraph becomes a bubble, and lines like "A) 1/6" become buttons.
const showReply = (reply) => {
  const options = [];
  reply.split('\n\n').forEach((paragraph) => {
    const lines = paragraph.split('\n').filter((line) => {
      const match = line.match(/^([A-D])\) (.*)$/);
      if (match) options.push({ letter: match[1], label: match[2] });
      return !match && line !== 'Reply with A, B, C or D.';
    });
    addBubble(lines.join('\n'), 'bot');
  });
  if (options.length > 0) addOptions(options);
};

// ---------- Talking to the server ----------

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

const setBusy = (value) => {
  busy = value;
  statusText.textContent = value ? 'Typing…' : 'Online';
  sendButton.disabled = value;
  student.disabled = value;
};

const send = async (text) => {
  if (busy) return;
  setBusy(true);
  closeOptions(text);
  addBubble(text, 'me');
  const typing = addTyping();

  try {
    const request = fetch('/demo/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: student.value, text }),
    });
    const [response] = await Promise.all([request, wait(500)]); // a short pause feels natural
    const body = await response.json();
    if (!body.success) throw new Error(body.error);
    typing.remove();
    showReply(body.data.reply);
  } catch (err) {
    const offline = err instanceof TypeError; // fetch could not reach the server
    typing.remove();
    addBubble(offline ? 'Cannot reach the server. Is it running?' : err.message, 'error');
  } finally {
    setBusy(false);
    input.focus({ preventScroll: true });
  }
};

form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = '';
  send(text);
});

// ---------- Starting up ----------

const startChat = () => {
  messages.replaceChildren();
  addOptions([{ label: 'Hi' }]);
};

const updateClock = () => {
  const now = new Date();
  document.getElementById('clock').textContent = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
};

// Shrinks the phone slightly on short screens, but never so much that text is hard to read
const fitPhone = () => {
  const spare = embedded ? 84 : 40; // room for margins, and for the student picker
  const fit = Math.min(1, Math.max(0.68, (window.innerHeight - spare) / 792));
  document.documentElement.style.setProperty('--fit', fit);
};

student.addEventListener('change', startChat);
window.addEventListener('resize', fitPhone);
setInterval(updateClock, 10000);
updateClock();
fitPhone();
startChat();
