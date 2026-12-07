import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export type WelcomeEmailProps = {
  name: string | null;
  vaultUrl: string;
  settingsUrl: string;
};

const COLORS = {
  background: "#f7f4ec",
  card: "#ffffff",
  text: "#1f2937",
  muted: "#6b7280",
  brand: "#0f766e",
  border: "#e5e1d6",
} as const;

export const WELCOME_SUBJECT = "Welcome to ProofVault";

const FIRST_STEPS = [
  "Upload a receipt or warranty card. We read it, set up the item and schedule your reminders.",
  "Forward purchase emails to your personal inbox address, shown in Settings.",
  "Renting? Create a rental case, add move-in and move-out photos, and keep your deposit evidence together.",
] as const;

export function WelcomeEmail({ name, vaultUrl, settingsUrl }: WelcomeEmailProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Your receipts, warranties and proof, in one place.</Preview>
      <Body style={{ backgroundColor: COLORS.background, fontFamily: "Helvetica, Arial, sans-serif", margin: 0, padding: "24px 0" }}>
        <Container style={{ backgroundColor: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, maxWidth: 520, padding: 32 }}>
          <Heading as="h1" style={{ color: COLORS.text, fontSize: 22, margin: "0 0 16px" }}>
            {name ? `Welcome, ${name}` : WELCOME_SUBJECT}
          </Heading>
          <Text style={{ color: COLORS.text, fontSize: 16, lineHeight: "24px", margin: "0 0 12px" }}>
            ProofVault keeps your receipts, warranties and rental evidence safe, and helps you use them when
            something goes wrong. Here is how to start:
          </Text>
          {FIRST_STEPS.map((step, index) => (
            <Text key={step} style={{ color: COLORS.text, fontSize: 14, lineHeight: "22px", margin: "0 0 8px" }}>
              {index + 1}. {step}
            </Text>
          ))}
          <Section style={{ margin: "20px 0 24px" }}>
            <Button
              href={vaultUrl}
              style={{ backgroundColor: COLORS.brand, borderRadius: 8, color: "#ffffff", fontSize: 15, padding: "12px 20px", textDecoration: "none" }}
            >
              Open your vault
            </Button>
          </Section>
          <Hr style={{ borderColor: COLORS.border, margin: "0 0 16px" }} />
          <Text style={{ color: COLORS.muted, fontSize: 12, lineHeight: "18px", margin: 0 }}>
            You can turn reminder emails off any time in{" "}
            <Link href={settingsUrl} style={{ color: COLORS.brand }}>
              Settings
            </Link>
            .
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
