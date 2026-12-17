const { z } = require('zod');

const createQuizSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
  subject: z.string().trim().min(2, 'Subject is required').max(50),
});

const updateQuizSchema = z
  .object({
    title: z.string().trim().min(3).max(100),
    subject: z.string().trim().min(2).max(50),
    status: z.enum(['DRAFT', 'PUBLISHED']),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Send at least one field to update',
  });

const createQuestionSchema = z.object({
  text: z.string().trim().min(5, 'Question text is too short').max(500),
  options: z
    .array(z.string().trim().min(1, 'Options cannot be empty'))
    .length(4, 'Exactly 4 options are required'),
  correctIndex: z.number().int().min(0).max(3, 'correctIndex must be 0, 1, 2 or 3'),
  topic: z.string().trim().min(2, 'Topic is required').max(50),
});

module.exports = { createQuizSchema, updateQuizSchema, createQuestionSchema };