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

export type ReminderKind = "warranty" | "return";

export type ReminderEmailProps = {
  kind: ReminderKind;
  itemName: string;
  deadline: string;
  daysLeft: number;
  itemUrl: string;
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

function describeDaysLeft(daysLeft: number): string {
  if (daysLeft <= 0) return "today";
  if (daysLeft === 1) return "tomorrow";
  return `in ${daysLeft} days`;
}

function describeDeadline({ kind, deadline, daysLeft }: ReminderEmailProps): string {
  const when = describeDaysLeft(daysLeft);
  return kind === "warranty"
    ? `The warranty ends on ${deadline} (${when}).`
    : `The return window closes on ${deadline} (${when}).`;
}

export function buildReminderSubject({ kind, itemName, daysLeft }: ReminderEmailProps): string {
  const event = kind === "warranty" ? "Warranty ends" : "Return window closes";
  return `${event} ${describeDaysLeft(daysLeft)}: ${itemName}`;
}

export function ReminderEmail(props: ReminderEmailProps) {
  const { itemName, itemUrl, settingsUrl } = props;
  const headline = buildReminderSubject(props);

  return (
    <Html lang="en">
      <Head />
      <Preview>{headline}</Preview>
      <Body style={{ backgroundColor: COLORS.background, fontFamily: "Helvetica, Arial, sans-serif", margin: 0, padding: "24px 0" }}>
        <Container style={{ backgroundColor: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, maxWidth: 520, padding: 32 }}>
          <Heading as="h1" style={{ color: COLORS.text, fontSize: 22, margin: "0 0 16px" }}>
            {headline}
          </Heading>
          <Text style={{ color: COLORS.text, fontSize: 16, lineHeight: "24px", margin: "0 0 8px" }}>
            {describeDeadline(props)}
          </Text>
          <Text style={{ color: COLORS.muted, fontSize: 14, lineHeight: "22px", margin: "0 0 24px" }}>
            Item: {itemName}
          </Text>
          <Section style={{ margin: "0 0 24px" }}>
            <Button
              href={itemUrl}
              style={{ backgroundColor: COLORS.brand, borderRadius: 8, color: "#ffffff", fontSize: 15, padding: "12px 20px", textDecoration: "none" }}
            >
              View item
            </Button>
          </Section>
          <Hr style={{ borderColor: COLORS.border, margin: "0 0 16px" }} />
          <Text style={{ color: COLORS.muted, fontSize: 12, lineHeight: "18px", margin: 0 }}>
            You receive this because reminder emails are on for your ProofVault account.{" "}
            <Link href={settingsUrl} style={{ color: COLORS.brand }}>
              Change this in Settings
            </Link>
            .
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
