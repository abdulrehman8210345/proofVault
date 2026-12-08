"use client";

import { ArrowUp } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { usePlaying } from "./motion/use-scene";

export type ChatScenario = {
  question: string;
  answer: string;
  citation?: string;
  notFound?: boolean;
};

type Phase = "typing" | "sent" | "thinking" | "answering" | "holding";
type Turn = { id: number; scenario: ChatScenario };

const CHAR_MS = 38;
const HOLD_MS = 2800;
const MAX_FINISHED_TURNS = 3;

function wordDelay(index: number): number {
  return 42 + (index % 3) * 18;
}

function Citation({ scenario }: { scenario: ChatScenario }) {
  if (scenario.notFound) {
    return (
      <span className="mt-2 inline-block rounded-md border border-stamp px-1.5 py-0.5 font-mono text-[11px] tracking-wide text-stamp-ink uppercase">
        Not in your documents
      </span>
    );
  }
  if (!scenario.citation) return null;

  return (
    <span className="mt-2 inline-block rounded-md bg-lime px-1.5 py-0.5 font-mono text-[11px] tracking-wide text-teal uppercase">
      {scenario.citation}
    </span>
  );
}

type TurnViewProps = {
  scenario: ChatScenario;
  showUser: boolean;
  visibleWords: number;
  showCitation: boolean;
  thinking: boolean;
};

function TurnView({ scenario, showUser, visibleWords, showCitation, thinking }: TurnViewProps) {
  const words = scenario.answer.split(" ");

  return (
    <>
      {showUser ? (
        <motion.div
          layout="position"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-teal px-3.5 py-2.5 text-[15px] leading-snug text-ivory shadow-soft"
        >
          {scenario.question}
        </motion.div>
      ) : null}

      {thinking ? (
        <motion.div
          layout="position"
          className="flex items-center gap-1.5 self-start rounded-2xl rounded-bl-md border border-teal/10 bg-card px-3.5 py-3 shadow-sm"
        >
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              className="size-1.5 rounded-full bg-teal/60"
              animate={{ opacity: [0.25, 1, 0.25] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
            />
          ))}
        </motion.div>
      ) : null}

      {visibleWords > 0 ? (
        <motion.div
          layout="position"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-[92%] self-start rounded-2xl rounded-bl-md border border-teal/10 bg-card px-3.5 py-3 text-[15px] leading-snug shadow-sm"
        >
          {words.slice(0, visibleWords).join(" ")}
          {showCitation ? <Citation scenario={scenario} /> : null}
        </motion.div>
      ) : null}
    </>
  );
}

type AskChatDemoProps = { scenarios: ChatScenario[]; scope?: string; className?: string; bare?: boolean };

export function AskChatDemo({ scenarios, scope = "All documents", className, bare = false }: AskChatDemoProps) {
  const { ref, playing, reducedMotion } = usePlaying();
  const nextId = useRef(1);
  const [finished, setFinished] = useState<Turn[]>([]);
  const [turnId, setTurnId] = useState(0);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [chars, setChars] = useState(0);
  const [words, setWords] = useState(0);

  const scenario = scenarios[index];
  const answerLength = scenario.answer.split(" ").length;

  useEffect(() => {
    if (!playing) return;

    let timer: ReturnType<typeof setTimeout>;

    if (phase === "typing") {
      timer =
        chars < scenario.question.length
          ? setTimeout(() => setChars((value) => value + 1), CHAR_MS)
          : setTimeout(() => setPhase("sent"), 450);
    } else if (phase === "sent") {
      timer = setTimeout(() => setPhase("thinking"), 350);
    } else if (phase === "thinking") {
      timer = setTimeout(() => setPhase("answering"), 900);
    } else if (phase === "answering") {
      timer =
        words < answerLength
          ? setTimeout(() => setWords((value) => value + 1), wordDelay(words))
          : setTimeout(() => setPhase("holding"), 300);
    } else {
      timer = setTimeout(() => {
        setFinished((turns) => [...turns, { id: turnId, scenario }].slice(-MAX_FINISHED_TURNS));
        setTurnId(nextId.current);
        nextId.current += 1;
        setIndex((value) => (value + 1) % scenarios.length);
        setChars(0);
        setWords(0);
        setPhase("typing");
      }, HOLD_MS);
    }

    return () => clearTimeout(timer);
  }, [playing, phase, chars, words, answerLength, scenario, turnId, scenarios.length]);

  const typedText = phase === "typing" && !reducedMotion ? scenario.question.slice(0, chars) : "";
  const sendReady = typedText.length > 0 && chars >= scenario.question.length;

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Animated example of asking questions about your documents"
      className={cn(
        "flex h-[440px] flex-col",
        bare ? "bg-background" : "overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-lift",
        className,
      )}
    >
      <p className="sr-only">
        Example: {scenarios[0].question} {scenarios[0].answer}
      </p>

      <div aria-hidden className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-teal/10 bg-card/70 px-4 py-3">
          <span className="font-mono text-xs tracking-widest text-teal uppercase">Ask · {scope}</span>
          <span className="font-mono text-[11px] tracking-widest text-teal/50 uppercase">Sample conversation</span>
        </div>

        <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden p-4 [mask-image:linear-gradient(to_bottom,transparent,black_24%)]">
          {reducedMotion ? (
            scenarios.slice(0, 2).map((item) => (
              <TurnView
                key={item.question}
                scenario={item}
                showUser
                thinking={false}
                visibleWords={item.answer.split(" ").length}
                showCitation
              />
            ))
          ) : (
            <>
              {finished.map((turn) => (
                <TurnView
                  key={turn.id}
                  scenario={turn.scenario}
                  showUser
                  thinking={false}
                  visibleWords={turn.scenario.answer.split(" ").length}
                  showCitation
                />
              ))}
              <TurnView
                key={turnId}
                scenario={scenario}
                showUser={phase !== "typing"}
                thinking={phase === "thinking"}
                visibleWords={phase === "answering" || phase === "holding" ? words : 0}
                showCitation={phase === "holding" || (phase === "answering" && words >= answerLength)}
              />
            </>
          )}
        </div>

        <div className="border-t border-teal/10 bg-card/60 p-3">
          <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-teal/20 bg-background px-3.5 shadow-sm">
            <span className={cn("text-[15px]", typedText ? "text-foreground" : "text-teal/45")}>
              {typedText || "Ask about your documents"}
              {phase === "typing" && playing ? (
                <span className="ml-px inline-block h-4 w-px animate-pulse bg-teal align-middle" />
              ) : null}
            </span>
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                sendReady ? "bg-lime text-teal" : "bg-teal/10 text-teal/50",
              )}
            >
              <ArrowUp className="size-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
