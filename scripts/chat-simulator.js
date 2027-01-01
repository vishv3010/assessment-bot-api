// Pretends to be the chat platform (like WhatsApp) and plays a quiz through the webhook.
//
// Usage:
//   npm run chat                               -> interactive: you type the answers
//   npm run chat -- +910000000002              -> interactive, as another student
//   npm run chat -- +910000000001 B A B C      -> automatic: sends these answers in order
//
// Needs the server running (npm run dev) and WEBHOOK_SECRET in .env.

require('dotenv').config({ quiet: true });
const readline = require('readline/promises');

const BASE_URL = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}`;
const SECRET = process.env.WEBHOOK_SECRET;

const [phone = '+910000000001', ...presetAnswers] = process.argv.slice(2);

const sendMessage = async (text) => {
  const response = await fetch(`${BASE_URL}/api/webhook/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-webhook-secret': SECRET },
    body: JSON.stringify({ from: phone, text, timestamp: new Date().toISOString() }),
  });

  const body = await response.json();
  if (!body.success) {
    throw new Error(`Server replied ${response.status}: ${body.error}`);
  }
  return body.data.reply;
};

const show = (who, text) => {
  console.log(`\n${who}: ${text.split('\n').join(`\n${' '.repeat(who.length + 2)}`)}`);
};

const isFinished = (reply) => reply.includes('Quiz complete') || reply.includes('no quizzes') || reply.includes('not registered');

const main = async () => {
  if (!SECRET) {
    console.error('WEBHOOK_SECRET is missing. Add it to your .env file first.');
    process.exit(1);
  }

  console.log(`Chatting as ${phone} with ${BASE_URL}`);

  // The first message starts the next quiz (or continues an unfinished one)
  show('Student', 'Hi');
  let reply = await sendMessage('Hi');
  show('Bot', reply);

  const rl = presetAnswers.length === 0
    ? readline.createInterface({ input: process.stdin, output: process.stdout })
    : null;

  while (!isFinished(reply)) {
    let answer;

    if (rl) {
      try {
        answer = await rl.question('\nYour answer (A/B/C/D, or "quit"): ');
      } catch {
        break; // input was closed (for example Ctrl + C)
      }
      if (answer.trim().toLowerCase() === 'quit') break;
    } else {
      answer = presetAnswers.shift();
      if (!answer) {
        console.log('\n(No more preset answers. The quiz stays open, so run the script again to continue.)');
        break;
      }
      show('Student', answer);
    }

    reply = await sendMessage(answer);
    show('Bot', reply);
  }

  if (rl) rl.close();
};

main().catch((err) => {
  console.error(`\nError: ${err.message}`);
  if (err.cause?.code === 'ECONNREFUSED') {
    console.error('Is the server running? Start it with: npm run dev');
  }
  process.exit(1);
});
