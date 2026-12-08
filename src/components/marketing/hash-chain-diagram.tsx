import { cn } from "@/lib/utils";

type Block = { number: number; previous: string; hash: string; broken?: boolean };

function ChainBlock({ number, previous, hash, broken }: Block) {
  return (
    <li className={cn("border p-4", broken ? "border-stamp bg-stamp/5" : "border-teal/25 bg-background")}>
      <p className="font-mono text-xs tracking-widest text-teal/65 uppercase">Event {number}</p>
      <dl className="mt-3 space-y-1.5 font-mono text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-teal/55">links to</dt>
          <dd>{previous}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-teal/55">fingerprint</dt>
          <dd className={cn(broken && "font-medium text-stamp-ink")}>{hash}</dd>
        </div>
      </dl>
    </li>
  );
}

export function HashChainDiagram() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="font-mono text-xs tracking-widest text-teal/65 uppercase">1 · Each event links to the one before</p>
        <ol className="grid gap-3 sm:grid-cols-3" aria-label="Three events, each linked to the one before">
          <ChainBlock number={1} previous="start" hash="a3f9…10c2" />
          <ChainBlock number={2} previous="a3f9…10c2" hash="7c21…9d4e" />
          <ChainBlock number={3} previous="7c21…9d4e" hash="e84b…52aa" />
        </ol>
      </div>

      <div className="space-y-3">
        <p className="font-mono text-xs tracking-widest text-stamp-ink uppercase">2 · Someone edits event 2</p>
        <ol className="grid gap-3 sm:grid-cols-3" aria-label="The same events after an edit">
          <ChainBlock number={1} previous="start" hash="a3f9…10c2" />
          <ChainBlock number={2} previous="a3f9…10c2" hash="b017…ee63" broken />
          <ChainBlock number={3} previous="7c21…9d4e" hash="e84b…52aa" />
        </ol>
        <p className="max-w-xl text-sm text-teal/70">
          Event 2&apos;s fingerprint changed, but event 3 still points to the old one. Verifying shows exactly where
          the record stops matching.
        </p>
      </div>
    </div>
  );
}
