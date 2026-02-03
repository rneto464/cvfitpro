export const FILE_LIMITS = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_MIME_TYPES: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
    "application/msword", // .doc
  ],
  ALLOWED_EXTENSIONS: [".pdf", ".docx", ".doc"],
} as const;

export const TEXT_LIMITS = {
  MAX_RESUME_LENGTH: 50000, // caracteres
  MAX_JOB_DESCRIPTION_LENGTH: 10000, // caracteres
  MIN_RESUME_LENGTH: 100,
  MIN_JOB_DESCRIPTION_LENGTH: 50,
} as const;
