const { z } = require('zod');

// The message a chat platform (like WhatsApp) sends us for every student reply
const chatMessageSchema = z.object({
  from: z.string().trim().regex(/^\+\d{10,15}$/, 'from must be a phone number like +910000000001'),
  text: z.string().trim().min(1, 'text is required').max(500),
  timestamp: z.iso.datetime().optional(),
});

// The public demo page may only speak for the three fake students added by the seed script
const demoMessageSchema = chatMessageSchema.extend({
  from: z.enum(['+910000000001', '+910000000002', '+910000000003'], 'Only the sample students can use the demo'),
});

module.exports = { chatMessageSchema, demoMessageSchema };
