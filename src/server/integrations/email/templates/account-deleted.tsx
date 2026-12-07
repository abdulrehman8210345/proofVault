import { Body, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";

export const ACCOUNT_DELETED_SUBJECT = "Your ProofVault account has been deleted";

const COLORS = {
  background: "#f7f4ec",
  card: "#ffffff",
  text: "#1f2937",
  muted: "#6b7280",
  border: "#e5e1d6",
} as const;

export function AccountDeletedEmail({ name }: { name: string | null }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{ACCOUNT_DELETED_SUBJECT}</Preview>
      <Body style={{ backgroundColor: COLORS.background, fontFamily: "Helvetica, Arial, sans-serif", margin: 0, padding: "24px 0" }}>
        <Container style={{ backgroundColor: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, maxWidth: 520, padding: 32 }}>
          <Heading as="h1" style={{ color: COLORS.text, fontSize: 22, margin: "0 0 16px" }}>
            {ACCOUNT_DELETED_SUBJECT}
          </Heading>
          <Text style={{ color: COLORS.text, fontSize: 16, lineHeight: "24px", margin: "0 0 8px" }}>
            {name ? `Hi ${name}, we` : "We"} have permanently deleted your account, your documents, and all
            related records.
          </Text>
          <Text style={{ color: COLORS.muted, fontSize: 14, lineHeight: "22px", margin: 0 }}>
            This cannot be undone. You are welcome to create a new account at any time.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
