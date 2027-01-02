// Every button sends a real request. Nothing on this page is faked.
const card = (id) => document.getElementById(id);

let token = ''; // kept only in memory, so closing or reloading the page logs out

// ---------- Helpers ----------

const el = (tag, text = '', className = '') => {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
};

const MEANING = {
  200: 'OK', 201: 'Created', 400: 'Bad input', 401: 'Not accepted', 403: 'Not allowed', 404: 'Not found', 429: 'Too many requests',
};

// Sends a request and returns everything we want to show
const call = async (method, url, { body, bearer } = {}) => {
  const response = await fetch(url, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(bearer && { Authorization: `Bearer ${bearer}` }) },
    body: body && JSON.stringify(body),
  });
  return { method, url, body, status: response.status, reply: await response.json() };
};

const statusLine = (status) => el('p', `${status} ${MEANING[status] || ''}`, `status ${status < 400 ? 'ok' : 'stop'}`);

const exchange = ({ method, url, body, reply }) => {
  const box = el('pre');
  box.append(el('b', 'Sent: '), `${method} ${url}${body ? ` ${JSON.stringify(body)}` : ''}\n`, el('b', 'Reply: '), JSON.stringify(reply));
  return box;
};

const show = (id, ...content) => card(id).querySelector('.result').replaceChildren(...content);

// Connects a button to an action, and shows a clear message if the server is off
const onClick = (id, action) => {
  const button = card(id).querySelector('button');
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await action();
    } catch {
      show(id, el('p', 'Cannot reach the server. Is it running?', 'status stop'));
    }
    button.disabled = false;
  });
};

// ---------- Tokens ----------

// A token has 3 parts: header.payload.signature. The first two are readable text in base64url.
const toText = (part) => atob(part.replace(/-/g, '+').replace(/_/g, '/'));
const toPart = (text) => btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const readToken = (value) => JSON.parse(toText(value.split('.')[1]));

// Changes the role but keeps the old signature, like an attacker would
const forgeAdmin = (value) => {
  const [header, , signature] = value.split('.');
  return [header, toPart(JSON.stringify({ ...readToken(value), role: 'ADMIN' })), signature].join('.');
};

const setLoggedIn = (loggedIn) => {
  document.querySelectorAll('.needs-login').forEach((button) => {
    button.disabled = !loggedIn;
    button.title = loggedIn ? '' : 'Log in first';
  });
};

// ---------- The six features ----------

card('jwt').querySelector('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.target.querySelector('button');
  button.disabled = true;
  try {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const { status, reply } = await call('POST', '/api/auth/login', { body: { email, password } });
    token = '';

    if (!reply.success) {
      show('jwt', statusLine(status), el('p', reply.error));
    } else if (reply.data.user.role !== 'TEACHER') {
      show('jwt', el('p', 'Please use a teacher account for this page.', 'status stop'));
    } else {
      token = reply.data.token;
      const { userId, role, exp } = readToken(token);
      const box = el('pre');
      box.append(
        el('b', 'Token: '), `${token.slice(0, 26)}...\n`, el('b', 'Inside it: '),
        `user ${userId}, role ${role}\n`, el('b', 'Works until: '),
        new Date(exp * 1000).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
      );
      show('jwt', statusLine(status), box);
      document.getElementById('password').value = '';
    }
    setLoggedIn(Boolean(token));
  } catch {
    show('jwt', el('p', 'Cannot reach the server. Is it running?', 'status stop'));
  }
  button.disabled = false;
});

onClick('forged', async () => {
  const result = await call('GET', '/api/schools', { bearer: forgeAdmin(token) }); // an admin-only route
  show('forged', statusLine(result.status), exchange(result));
});

onClick('roles', async () => {
  const body = { name: 'New Teacher', email: 'new@example.com', password: 'Example-pass-1' };
  const result = await call('POST', '/api/auth/register', { bearer: token, body });
  show('roles', statusLine(result.status), exchange({ ...result, body: undefined }));
});

onClick('validation', async () => {
  const result = await call('POST', '/api/quizzes', { bearer: token, body: { title: 'Hi', subject: '' } });
  show('validation', statusLine(result.status), exchange(result));
});

onClick('limit', async () => {
  const row = el('div', '', 'tries');
  show('limit', row);
  let last;
  for (let i = 1; i <= 6; i += 1) { // one after another, so the order is clear
    last = await call('GET', '/features/limited');
    row.append(el('span', `${i}: ${last.status}`, `status-${last.status}`));
    row.lastChild.style.color = last.status === 429 ? 'var(--stop)' : 'var(--ok)';
  }
  card('limit').querySelector('.result').append(exchange(last));

  // Wait for the 10-second window to end, so the next try starts fresh
  const button = card('limit').querySelector('button');
  for (let seconds = 10; seconds > 0; seconds -= 1) {
    button.textContent = `Ready again in ${seconds}`;
    await new Promise((resolve) => { setTimeout(resolve, 1000); });
  }
  button.textContent = 'Send 6 requests';
});

onClick('webhook', async () => {
  const result = await call('POST', '/api/webhook/chat', { body: { from: '+910000000001', text: 'B' } });
  show('webhook', statusLine(result.status), exchange(result));
});

setLoggedIn(false);
