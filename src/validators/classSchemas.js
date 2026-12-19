const { z } = require('zod');

const createClassSchema = z.object({
  name: z.string().trim().min(1, 'Class name is required').max(50),
  grade: z.number().int().min(1).max(12),
});

const studentSchema = z.object({
  name: z.string().trim().min(2, 'Student name is required').max(100),
  phone: z.string().trim().regex(/^\+\d{10,15}$/, 'Phone must look like +910000000001'),
});

const addStudentsSchema = z.object({
  students: z
    .array(studentSchema)
    .min(1, 'Add at least one student')
    .max(100)
    .refine(
      (list) => new Set(list.map((s) => s.phone)).size === list.length,
      { message: 'Duplicate phone numbers in the request' }
    ),
});

const createAssignmentSchema = z.object({
  quizId: z.number().int().positive(),
  classId: z.number().int().positive(),
  dueDate: z.coerce.date().refine((date) => date > new Date(), {
    message: 'Due date must be in the future',
  }),
});

module.exports = { createClassSchema, addStudentsSchema, createAssignmentSchema };