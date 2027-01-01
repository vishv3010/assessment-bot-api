const { z } = require('zod');

const createSchoolSchema = z.object({
  name: z.string().trim().min(2, 'School name is required').max(150),
  district: z.string().trim().min(2, 'District is required').max(100),
});

module.exports = { createSchoolSchema };
