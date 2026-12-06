import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export type ClaimLetterEmailProps = {
  subject: string;
  body: string;
  senderName: string;
  senderEmail: string;
};

const COLORS = {
  background: "#f7f4ec",
  card: "#ffffff",
  text: "#1f2937",
  muted: "#6b7280",
  border: "#e5e1d6",
} as const;

export function ClaimLetterEmail({ subject, body, senderName, senderEmail }: ClaimLetterEmailProps) {
  const paragraphs = body.split(/\n{2,}/).map((paragraph) => paragraph.trim());

  return (
    <Html lang="en">
      <Head />
      <Preview>{subject}</Preview>
      <Body style={{ backgroundColor: COLORS.background, fontFamily: "Helvetica, Arial, sans-serif", margin: 0, padding: "24px 0" }}>
        <Container style={{ backgroundColor: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, maxWidth: 560, padding: 32 }}>
          <Text style={{ color: COLORS.muted, fontSize: 13, margin: "0 0 16px" }}>
            {senderName} ({senderEmail}) sent you this letter through ProofVault. The signed letter is
            attached as a PDF. Reply to this email to answer them directly.
          </Text>
          <Hr style={{ borderColor: COLORS.border, margin: "0 0 16px" }} />
          <Section>
            {paragraphs.map((paragraph, index) => (
              <Text key={index} style={{ color: COLORS.text, fontSize: 15, lineHeight: "24px", margin: "0 0 12px" }}>
                {paragraph}
              </Text>
            ))}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
