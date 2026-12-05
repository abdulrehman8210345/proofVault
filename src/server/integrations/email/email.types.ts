export type EmailAttachment = {
  filename: string;
  content: Buffer;
};

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  cc?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  idempotencyKey?: string;
};

export type SentEmail = {
  messageId: string | null;
};

export type EmailDriver = {
  send(email: OutgoingEmail): Promise<SentEmail>;
};
