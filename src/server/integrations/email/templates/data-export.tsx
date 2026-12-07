import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export type DataExportEmailProps = {
  name: string | null;
  downloadUrl: string;
  expiresInHours: number;
};

const COLORS = {
  background: "#f7f4ec",
  card: "#ffffff",
  text: "#1f2937",
  muted: "#6b7280",
  brand: "#0f766e",
  border: "#e5e1d6",
} as const;

export const DATA_EXPORT_SUBJECT = "Your ProofVault data export is ready";

export function DataExportEmail({ name, downloadUrl, expiresInHours }: DataExportEmailProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{DATA_EXPORT_SUBJECT}</Preview>
      <Body style={{ backgroundColor: COLORS.background, fontFamily: "Helvetica, Arial, sans-serif", margin: 0, padding: "24px 0" }}>
        <Container style={{ backgroundColor: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, maxWidth: 520, padding: 32 }}>
          <Heading as="h1" style={{ color: COLORS.text, fontSize: 22, margin: "0 0 16px" }}>
            {DATA_EXPORT_SUBJECT}
          </Heading>
          <Text style={{ color: COLORS.text, fontSize: 16, lineHeight: "24px", margin: "0 0 8px" }}>
            {name ? `Hi ${name}, your` : "Your"} export contains your data as JSON files and every document you
            uploaded.
          </Text>
          <Text style={{ color: COLORS.muted, fontSize: 14, lineHeight: "22px", margin: "0 0 24px" }}>
            The download link works for {expiresInHours} hours. After that the file is deleted and you can
            request a new export from Settings.
          </Text>
          <Section style={{ margin: "0 0 24px" }}>
            <Button
              href={downloadUrl}
              style={{ backgroundColor: COLORS.brand, borderRadius: 8, color: "#ffffff", fontSize: 15, padding: "12px 20px", textDecoration: "none" }}
            >
              Download export
            </Button>
          </Section>
          <Hr style={{ borderColor: COLORS.border, margin: "0 0 16px" }} />
          <Text style={{ color: COLORS.muted, fontSize: 12, lineHeight: "18px", margin: 0 }}>
            Anyone with this link can download the file, so do not forward this email.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
