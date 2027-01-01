// Describes every endpoint in the OpenAPI format. Swagger UI turns this into the page at /api/docs.

const json = (schema, example) => ({ 'application/json': { schema, ...(example && { example }) } });

const ok = (description, example) => ({
  description,
  content: json({ type: 'object' }, { success: true, data: example }),
});

const fail = (description, error) => ({
  description,
  content: json({ $ref: '#/components/schemas/Error' }, { success: false, error }),
});

const body = (properties, required, example) => ({
  required: true,
  content: json({ type: 'object', properties, required }, example),
});

const idParam = (name = 'id') => ({
  name, in: 'path', required: true, schema: { type: 'integer' }, example: 1,
});

const assignmentQuery = {
  name: 'assignmentId', in: 'query', required: false, schema: { type: 'integer' },
  description: 'Only count this assignment. Leave empty for all.',
};

const text = { type: 'string' };
const int = { type: 'integer' };
const e400 = fail('Invalid input', 'title: Title must be at least 3 characters');
const e401 = fail('Missing or invalid token', 'Login required');
const e403 = fail('Wrong role', 'You do not have permission to do this');
const e404 = (what) => fail(`${what} not found, or belongs to another teacher`, `${what} not found`);

const auth = [{ bearerAuth: [] }];
const quiz = { id: 1, title: 'Fractions Basics', subject: 'Math', status: 'PUBLISHED', teacherId: 1 };
const klass = { id: 1, name: '6A', grade: 6 };

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Student Assessment Bot API',
    version: '1.0.0',
    description:
      'Teachers create quizzes, students answer them through a chat webhook, and teachers see class reports. ' +
      'Learning project: fake sample data only.\n\n' +
      '**To try it:** run `POST /api/auth/login`, copy the token, click **Authorize** and paste it. ' +
      'The webhook needs the webhook secret instead of a token.',
  },
  servers: [{ url: '/', description: 'This server' }],
  tags: [
    { name: 'Auth' }, { name: 'Schools' }, { name: 'Quizzes' }, { name: 'Classes' },
    { name: 'Assignments' }, { name: 'Chat webhook' }, { name: 'Reports' }, { name: 'System' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      webhookSecret: { type: 'apiKey', in: 'header', name: 'x-webhook-secret' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: { success: { type: 'boolean', example: false }, error: text },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'], summary: 'Is the server and database up?',
        responses: {
          200: ok('Up', { status: 'running', database: 'connected' }),
          503: fail('Database down', 'Database is not reachable'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Log in and get a token (5 tries per 15 minutes)',
        requestBody: body({ email: text, password: text }, ['email', 'password'],
          { email: 'teacher@example.com', password: 'your-password' }),
        responses: {
          200: ok('Logged in', { token: 'eyJ...', user: { id: 1, name: 'Asha Teacher', role: 'TEACHER' } }),
          400: e400, 401: fail('Wrong login', 'Invalid email or password'),
          429: fail('Too many tries', 'Too many requests, please try again later'),
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Create a teacher account (admin only)', security: auth,
        requestBody: body({ name: text, email: text, password: text, schoolId: int }, ['name', 'email', 'password'],
          { name: 'New Teacher', email: 'new@example.com', password: 'Choose-a-password', schoolId: 1 }),
        responses: {
          201: ok('Created', { id: 3, name: 'New Teacher', role: 'TEACHER' }),
          400: e400, 401: e401, 403: e403, 404: fail('Unknown school', 'School not found'),
          409: fail('Duplicate email', 'Email already in use'),
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'], summary: 'Who am I?', security: auth,
        responses: { 200: ok('The logged-in user', { id: 1, name: 'Asha Teacher', role: 'TEACHER' }), 401: e401 },
      },
    },
    '/api/schools': {
      get: {
        tags: ['Schools'], summary: 'List schools (admin only)', security: auth,
        responses: { 200: ok('Schools', [{ id: 1, name: 'Sunrise Public School', district: 'Demo District' }]), 401: e401, 403: e403 },
      },
      post: {
        tags: ['Schools'], summary: 'Create a school (admin only)', security: auth,
        requestBody: body({ name: text, district: text }, ['name', 'district'],
          { name: 'Green Valley School', district: 'Demo District' }),
        responses: { 201: ok('Created', { id: 2, name: 'Green Valley School' }), 400: e400, 401: e401, 403: e403 },
      },
    },
    '/api/quizzes': {
      get: {
        tags: ['Quizzes'], summary: 'List my quizzes', security: auth,
        responses: { 200: ok('My quizzes', [quiz]), 401: e401, 403: e403 },
      },
      post: {
        tags: ['Quizzes'], summary: 'Create a quiz (starts as a draft)', security: auth,
        requestBody: body({ title: text, subject: text }, ['title', 'subject'], { title: 'Simple Machines', subject: 'Science' }),
        responses: { 201: ok('Created', { ...quiz, id: 3, title: 'Simple Machines', status: 'DRAFT' }), 400: e400, 401: e401, 403: e403 },
      },
    },
    '/api/quizzes/{id}': {
      parameters: [idParam()],
      get: {
        tags: ['Quizzes'], summary: 'View one quiz with its questions', security: auth,
        responses: { 200: ok('The quiz', { ...quiz, questions: [] }), 400: fail('Bad id', 'Id must be a number'), 401: e401, 404: e404('Quiz') },
      },
      patch: {
        tags: ['Quizzes'], summary: 'Edit or publish a quiz', security: auth,
        requestBody: body({ title: text, subject: text, status: { type: 'string', enum: ['DRAFT', 'PUBLISHED'] } }, undefined,
          { status: 'PUBLISHED' }),
        responses: { 200: ok('Updated', quiz), 400: fail('Rule broken', 'Cannot publish a quiz with no questions'), 401: e401, 404: e404('Quiz') },
      },
      delete: {
        tags: ['Quizzes'], summary: 'Delete a draft quiz', security: auth,
        responses: { 200: ok('Deleted', { id: 2 }), 400: fail('Published quiz', 'Only draft quizzes can be deleted'), 401: e401, 404: e404('Quiz') },
      },
    },
    '/api/quizzes/{id}/questions': {
      parameters: [idParam()],
      post: {
        tags: ['Quizzes'], summary: 'Add a question to a draft quiz', security: auth,
        requestBody: body(
          { text, options: { type: 'array', items: text, minItems: 4, maxItems: 4 }, correctIndex: { type: 'integer', minimum: 0, maximum: 3 }, topic: text },
          ['text', 'options', 'correctIndex', 'topic'],
          { text: 'Which one is a lever?', options: ['Seesaw', 'Ball', 'Rope', 'Book'], correctIndex: 0, topic: 'Levers' }),
        responses: { 201: ok('Added', { id: 5, topic: 'Levers' }), 400: e400, 401: e401, 404: e404('Quiz') },
      },
    },
    '/api/classes': {
      get: {
        tags: ['Classes'], summary: 'List my classes', security: auth,
        responses: { 200: ok('My classes', [{ ...klass, _count: { students: 8 } }]), 401: e401, 403: e403 },
      },
      post: {
        tags: ['Classes'], summary: 'Create a class', security: auth,
        requestBody: body({ name: text, grade: int }, ['name', 'grade'], { name: '7B', grade: 7 }),
        responses: { 201: ok('Created', { id: 2, name: '7B', grade: 7 }), 400: e400, 401: e401, 403: e403 },
      },
    },
    '/api/classes/{id}/students': {
      parameters: [idParam()],
      post: {
        tags: ['Classes'], summary: 'Add students to my class', security: auth,
        requestBody: body(
          { students: { type: 'array', items: { type: 'object', properties: { name: text, phone: text } } } }, ['students'],
          { students: [{ name: 'Student Nine', phone: '+910000000009' }] }),
        responses: {
          201: ok('Added', [{ id: 9, name: 'Student Nine' }]), 400: e400, 401: e401, 404: e404('Class'),
          409: fail('Duplicate phone', 'Phone number already registered: +910000000009'),
        },
      },
    },
    '/api/assignments': {
      post: {
        tags: ['Assignments'], summary: 'Assign a published quiz to a class', security: auth,
        requestBody: body({ quizId: int, classId: int, dueDate: { type: 'string', format: 'date-time' } }, ['quizId', 'classId', 'dueDate'],
          { quizId: 1, classId: 2, dueDate: '2030-01-15T18:00:00Z' }),
        responses: {
          201: ok('Assigned', { id: 2, quizId: 1, classId: 2 }),
          400: fail('Rule broken', 'Only published quizzes can be assigned'), 401: e401, 404: e404('Quiz'),
          409: fail('Already assigned', 'This quiz is already assigned to this class'),
        },
      },
    },
    '/api/webhook/chat': {
      post: {
        tags: ['Chat webhook'], summary: 'Receive a student message and get the reply text', security: [{ webhookSecret: [] }],
        requestBody: body({ from: text, text, timestamp: { type: 'string', format: 'date-time' } }, ['from', 'text'],
          { from: '+910000000001', text: 'Hi' }),
        responses: {
          200: ok('The reply to send back', { to: '+910000000001', reply: 'Correct!\n\nQ2/4: ...' }),
          400: e400, 401: fail('Wrong secret', 'Invalid webhook secret'),
          429: fail('Too many messages', 'Too many requests, please try again later'),
        },
      },
    },
    '/api/reports/classes/{id}': {
      parameters: [idParam(), assignmentQuery],
      get: {
        tags: ['Reports'], summary: 'Class average, top 5 and who has not attempted', security: auth,
        responses: {
          200: ok('The report', { class: klass, classAverage: 65, topStudents: [{ name: 'Student Four', averageScore: 100 }], assignments: [] }),
          401: e401, 404: e404('Class'),
        },
      },
    },
    '/api/reports/classes/{id}/topics': {
      parameters: [idParam(), assignmentQuery],
      get: {
        tags: ['Reports'], summary: 'Average score per topic, weakest first', security: auth,
        responses: {
          200: ok('The report', { weakTopics: ['Comparing fractions'], topics: [{ topic: 'Comparing fractions', averageScore: 40 }] }),
          401: e401, 404: e404('Class'),
        },
      },
    },
  },
};
