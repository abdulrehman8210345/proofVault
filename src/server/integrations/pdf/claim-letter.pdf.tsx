import "server-only";

import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 56, fontSize: 11, lineHeight: 1.5, fontFamily: "Helvetica", color: "#1f2937" },
  date: { marginBottom: 20, color: "#6b7280" },
  subject: { fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 18 },
  paragraph: { marginBottom: 10 },
  attachmentsTitle: { marginTop: 18, fontFamily: "Helvetica-Bold" },
  attachment: { marginLeft: 8 },
  footer: { position: "absolute", left: 56, right: 56, bottom: 32, fontSize: 8, color: "#9ca3af" },
});

export type ClaimLetterPdfInput = {
  subject: string;
  body: string;
  dateLabel: string;
  attachmentNames: string[];
};

function ClaimLetterPdf({ subject, body, dateLabel, attachmentNames }: ClaimLetterPdfInput) {
  const paragraphs = body.split(/\n{2,}/).map((paragraph) => paragraph.trim());

  return (
    <Document title={subject} creator="ProofVault">
      <Page size="A4" style={styles.page}>
        <Text style={styles.date}>{dateLabel}</Text>
        <Text style={styles.subject}>{subject}</Text>
        {paragraphs.map((paragraph, index) => (
          <Text key={index} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}
        {attachmentNames.length > 0 ? (
          <View>
            <Text style={styles.attachmentsTitle}>Attachments</Text>
            {attachmentNames.map((name) => (
              <Text key={name} style={styles.attachment}>
                - {name}
              </Text>
            ))}
          </View>
        ) : null}
        <Text style={styles.footer} fixed>
          Prepared with ProofVault from the sender&apos;s own documents. This letter is not legal advice.
        </Text>
      </Page>
    </Document>
  );
}

export function renderClaimLetterPdf(input: ClaimLetterPdfInput): Promise<Buffer> {
  return renderToBuffer(<ClaimLetterPdf {...input} />);
}
