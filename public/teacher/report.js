// This page only shows numbers. The server does all the calculating.
const $ = (id) => document.getElementById(id);

// The login token is kept until this browser tab is closed
const getToken = () => sessionStorage.getItem('token');

// ---------- Talking to the API ----------

const api = async (url, options = {}) => {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
    });
  } catch {
    throw new Error('Cannot reach the server. Is it running?');
  }
  const body = await response.json();
  if (!body.success) {
    const error = new Error(body.error);
    error.status = response.status;
    throw error;
  }
  return body.data;
};

// ---------- Drawing ----------

// Makes one element. textContent (not innerHTML) means a name can never run as code.
const el = (tag, text = '', className = '') => {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
};

const percent = (value) => (value === null ? 'No results yet' : `${value}%`);
const names = (students) => (students.length ? students.map((s) => s.name).join(', ') : 'Nobody');

const drawTopics = ({ topics, weakTopics }) => {
  $('topics').replaceChildren(...topics.map(({ topic, averageScore, correctAnswers, totalAnswers }) => {
    const weak = weakTopics.includes(topic);
    const row = el('div', '', weak ? 'topic weak' : 'topic');
    const title = el('div');
    title.append(el('span', topic), el('b', weak ? `${averageScore}%, needs work` : `${averageScore}%`));
    const track = el('div', '', 'track');
    const bar = el('div', '', 'bar');
    bar.style.width = `${averageScore}%`;
    track.append(bar);
    row.append(title, track, el('small', `${correctAnswers} of ${totalAnswers} answers correct`, 'muted'));
    return row;
  }));
  if (topics.length === 0) $('topics').append(el('p', 'No answers yet.', 'muted'));
};

const drawTop = (students) => {
  $('top').replaceChildren(...students.map((student) => {
    const row = el('li');
    row.append(el('span', student.name), el('b', `${student.averageScore}%`));
    return row;
  }));
  if (students.length === 0) $('top').append(el('li', 'Nobody has finished a quiz yet.', 'muted empty'));
};

const drawAssignments = (assignments, totalStudents) => {
  $('assignments').replaceChildren(...assignments.map((assignment) => {
    const box = el('div', '', 'assignment');
    const list = el('dl');
    const due = new Date(assignment.dueDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    [
      ['Due', due],
      ['Average', percent(assignment.averageScore)],
      ['Finished', `${assignment.completed} of ${totalStudents} students`],
      ['In progress', names(assignment.inProgress)],
      ['Not started', names(assignment.notAttempted)],
    ].forEach(([label, value]) => list.append(el('dt', label), el('dd', value)));
    box.append(el('h3', assignment.quizTitle), list);
    return box;
  }));
  if (assignments.length === 0) $('assignments').append(el('p', 'No quizzes given yet.', 'muted'));
};

// ---------- Screens ----------

const showLogin = (message = '') => {
  sessionStorage.removeItem('token');
  $('report').hidden = true;
  $('login').hidden = false;
  $('loginError').textContent = message;
  $('email').focus();
};

const handleError = (error) => {
  if (error.status === 401) return showLogin('Your login has expired. Please log in again.');
  $('reportError').textContent = error.message;
  return undefined;
};

const drawAverage = (value) => {
  const text = value === null ? '–' : `${value}%`;
  const changed = $('average').textContent !== '' && $('average').textContent !== text;
  $('average').textContent = text;
  if (changed) { // a short highlight, so the change is easy to notice
    $('average').classList.remove('changed');
    void $('average').offsetWidth; // restarts the animation
    $('average').classList.add('changed');
  }
};

// quiet = true is used for the automatic updates, so the page doesn't fade every few seconds
const loadReport = async (quiet = false) => {
  const classId = $('classes').value;
  const url = `/api/reports/classes/${classId}`;
  if (!quiet) {
    $('average').textContent = '';
    $('content').classList.add('loading');
    $('refresh').disabled = true;
  }
  try {
    const [report, topics] = await Promise.all([api(url), api(`${url}/topics`)]);
    if (classId !== $('classes').value) return; // the teacher switched class while we waited
    $('reportError').textContent = '';
    drawAverage(report.classAverage);
    $('counts').textContent = `${report.totalStudents} students, ${report.attemptsCompleted} finished quizzes`;
    drawTopics(topics);
    drawTop(report.topStudents);
    drawAssignments(report.assignments, report.totalStudents);
  } catch (error) {
    if (getToken()) handleError(error); // ignore late replies after logging out
  } finally {
    $('content').classList.remove('loading');
    $('refresh').disabled = false;
  }
};

const openReport = async () => {
  try {
    const [teacher, classes] = await Promise.all([api('/api/auth/me'), api('/api/classes')]);
    $('login').hidden = true;
    $('report').hidden = false;
    $('teacher').textContent = teacher.name;
    $('classes').replaceChildren(...classes.map((c) => new Option(`Class ${c.name}`, c.id)));

    const hasClasses = classes.length > 0;
    ['content', 'classes', 'refresh'].forEach((id) => { $(id).hidden = !hasClasses; });
    if (!hasClasses) {
      $('reportError').textContent = 'You have no classes yet.';
      return;
    }
    await loadReport();
  } catch (error) {
    if (error.status === 403) showLogin('This page is for teachers. Please use a teacher account.');
    else if (error.status === 401) showLogin('Your login has expired. Please log in again.');
    else showLogin(error.message);
  }
};

// ---------- Buttons ----------

$('login').addEventListener('submit', async (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  const button = event.target.querySelector('button');
  $('loginError').textContent = '';
  button.disabled = true;
  try {
    const { token } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: $('email').value, password: $('password').value }),
    });
    sessionStorage.setItem('token', token);
    $('password').value = '';
    await openReport();
  } catch (error) {
    $('loginError').textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

$('classes').addEventListener('change', () => loadReport());
$('refresh').addEventListener('click', () => loadReport());
$('logout').addEventListener('click', () => showLogin());

// Ask the server for new results every 3 seconds, but only while the report is on screen
setInterval(() => {
  const showing = !$('report').hidden && !$('content').hidden && !$('refresh').disabled;
  if (showing && !document.hidden) loadReport(true);
}, 3000);

document.documentElement.classList.toggle('embed', new URLSearchParams(window.location.search).has('embed'));

if (getToken()) openReport();
else showLogin();
