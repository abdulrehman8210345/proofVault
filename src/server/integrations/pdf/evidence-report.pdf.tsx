import "server-only";

import type { ReactNode } from "react";

import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

import type { ReportData } from "@/server/modules/evidence/evidence.report";

const COLORS = { text: "#1f2937", muted: "#6b7280", brand: "#0f766e", line: "#e5e1d6" };

const styles = StyleSheet.create({
  page: { padding: 44, paddingBottom: 56, fontSize: 9.5, lineHeight: 1.45, fontFamily: "Helvetica", color: COLORS.text },
  title: { fontSize: 20, lineHeight: 1.2, fontFamily: "Helvetica-Bold", color: COLORS.brand, marginBottom: 6 },
  subtitle: { color: COLORS.muted, marginBottom: 14 },
  heading: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 16, marginBottom: 6 },
  detail: { flexDirection: "row", marginBottom: 2 },
  detailLabel: { width: 100, color: COLORS.muted },
  detailValue: { flex: 1 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: COLORS.line, paddingVertical: 4 },
  headRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: COLORS.text, paddingBottom: 3 },
  headCell: { fontFamily: "Helvetica-Bold", fontSize: 8.5 },
  mono: { fontFamily: "Courier", fontSize: 7 },
  note: { color: COLORS.muted, marginTop: 4 },
  paragraph: { marginBottom: 5 },
  footer: { position: "absolute", left: 44, right: 44, bottom: 24, fontSize: 7.5, color: "#9ca3af", flexDirection: "row", justifyContent: "space-between" },
});

function formatDateTime(date: Date | null): string {
  return date ? date.toISOString().replace("T", " ").slice(0, 16) + " UTC" : "Not verified";
}

function splitHash(hash: string): string {
  return hash.length > 32 ? `${hash.slice(0, 32)}\n${hash.slice(32)}` : hash;
}

function describeChain(chain: ReportData["chain"]): string {
  if (chain.ok) {
    return chain.eventsChecked === 0
      ? "No events recorded yet."
      : `Intact: ${chain.eventsChecked} events verified through event #${chain.lastSeq}.`;
  }
  return `BROKEN at event #${chain.brokenAtSeq} (${chain.reason}). Do not rely on this record.`;
}

function Cell({ width, children, mono = false }: { width: number | string; children: ReactNode; mono?: boolean }) {
  return (
    <View style={{ width, paddingRight: 6 }}>
      {typeof children === "string" ? <Text style={mono ? styles.mono : undefined}>{children}</Text> : children}
    </View>
  );
}

function EvidenceReportPdf({ data }: { data: ReportData }) {
  const { subject, chain, documents, rooms, confirmedFindings, events } = data;
  const title = `Evidence report: ${subject.title}`;

  return (
    <Document title={title} creator="ProofVault">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Evidence report</Text>
        <Text style={styles.subtitle}>
          {subject.title} - prepared for {data.ownerName} on {formatDateTime(data.generatedAt)}
        </Text>

        <Text style={styles.heading} minPresenceAhead={70}>1. Summary</Text>
        {subject.details.map(({ label, value }) => (
          <View key={label} style={styles.detail}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text style={styles.detailValue}>{value}</Text>
          </View>
        ))}
        <View style={styles.detail}>
          <Text style={styles.detailLabel}>Record integrity</Text>
          <Text style={styles.detailValue}>{describeChain(chain)}</Text>
        </View>

        <Text style={styles.heading} minPresenceAhead={70}>2. Documents ({documents.length})</Text>
        <View style={styles.headRow}>
          <Cell width="24%"><Text style={styles.headCell}>File</Text></Cell>
          <Cell width="12%"><Text style={styles.headCell}>Uploaded</Text></Cell>
          <Cell width="42%"><Text style={styles.headCell}>SHA-256</Text></Cell>
          <Cell width="22%"><Text style={styles.headCell}>Verified</Text></Cell>
        </View>
        {documents.map((document) => (
          <View key={`${document.filename}-${document.sha256}`} style={styles.row} wrap={false}>
            <Cell width="24%">{document.filename}</Cell>
            <Cell width="12%">{document.uploadedAt.toISOString().slice(0, 10)}</Cell>
            <Cell width="42%" mono>{splitHash(document.sha256)}</Cell>
            <Cell width="22%">{formatDateTime(document.hashVerifiedAt)}</Cell>
          </View>
        ))}
        {documents.length === 0 ? <Text style={styles.note}>No documents.</Text> : null}

        {subject.type === "CASE" ? (
          <View>
            <Text style={styles.heading} minPresenceAhead={70}>3. Rooms and confirmed findings</Text>
            {rooms.map((room) => (
              <Text key={room.name}>
                {room.name}: {room.moveInPhotos} move-in photos, {room.moveOutPhotos} move-out photos
              </Text>
            ))}
            {rooms.length === 0 ? <Text style={styles.note}>No rooms recorded.</Text> : null}
            <Text style={[styles.paragraph, { marginTop: 8, fontFamily: "Helvetica-Bold" }]}>
              Findings the owner reviewed and confirmed
            </Text>
            {confirmedFindings.map((finding, index) => (
              <View key={index} style={{ marginBottom: 5 }} wrap={false}>
                <Text>
                  {finding.roomName} - {finding.area} ({finding.severity.toLowerCase()}), confirmed{" "}
                  {formatDateTime(finding.decidedAt)}
                </Text>
                <Text style={styles.note}>{finding.description}</Text>
                {finding.userNote ? <Text style={styles.note}>Owner note: {finding.userNote}</Text> : null}
              </View>
            ))}
            {confirmedFindings.length === 0 ? <Text style={styles.note}>No confirmed findings.</Text> : null}
          </View>
        ) : null}

        <Text style={styles.heading} minPresenceAhead={70}>{subject.type === "CASE" ? "4" : "3"}. Event record ({events.length})</Text>
        <View style={styles.headRow}>
          <Cell width="6%"><Text style={styles.headCell}>#</Text></Cell>
          <Cell width="29%"><Text style={styles.headCell}>Event</Text></Cell>
          <Cell width="19%"><Text style={styles.headCell}>Time</Text></Cell>
          <Cell width="46%"><Text style={styles.headCell}>Event hash</Text></Cell>
        </View>
        {events.map((event) => (
          <View key={event.seq} style={styles.row} wrap={false}>
            <Cell width="6%">{String(event.seq)}</Cell>
            <Cell width="29%">{event.type}</Cell>
            <Cell width="19%">{formatDateTime(event.occurredAt)}</Cell>
            <Cell width="46%" mono>{splitHash(event.eventHash)}</Cell>
          </View>
        ))}
        {data.eventsTruncated ? <Text style={styles.note}>Only the first {events.length} events are listed.</Text> : null}

        <Text style={styles.heading} minPresenceAhead={70}>{subject.type === "CASE" ? "5" : "4"}. How to verify a file yourself</Text>
        <Text style={styles.paragraph}>
          Compute the SHA-256 of the original file and compare it with the value listed above. If the values
          match, the file is exactly the one that was recorded.
        </Text>
        <Text style={styles.mono}>Windows (PowerShell): Get-FileHash .\file.pdf -Algorithm SHA256</Text>
        <Text style={styles.mono}>macOS / Linux: shasum -a 256 file.pdf</Text>

        <Text style={styles.heading} minPresenceAhead={70}>{subject.type === "CASE" ? "6" : "5"}. Important</Text>
        <Text style={styles.paragraph}>
          This report is informational and is not legal advice. Each event is linked to the one before it and
          signed, so later changes to the record can be detected. That makes the record tamper-evident, not
          tamper-proof.
        </Text>

        <View style={styles.footer} fixed>
          <Text>ProofVault evidence report</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export function renderEvidenceReportPdf(data: ReportData): Promise<Buffer> {
  return renderToBuffer(<EvidenceReportPdf data={data} />);
}
