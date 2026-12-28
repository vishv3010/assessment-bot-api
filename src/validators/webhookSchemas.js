const { z } = require('zod');

// The message a chat platform (like WhatsApp) sends us for every student reply
const chatMessageSchema = z.object({
  from: z.string().trim().regex(/^\+\d{10,15}$/, 'from must be a phone number like +910000000001'),
  text: z.string().trim().min(1, 'text is required').max(500),
  timestamp: z.iso.datetime().optional(),
});

module.exports = { chatMessageSchema };
