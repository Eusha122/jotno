"use client";
import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechResult { isFinal: boolean; 0: { transcript: string } }
interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
export type SpeechProblem = "unsupported" | "denied" | "network" | "other";

/** Bangla voice input with the browser's Web Speech API. Typing always works when this does not. */
export function useSpeech(onFinal: (text: string) => void) {
  const rec = useRef<Recognition | null>(null), cb = useRef(onFinal);
  const [listening, setListening] = useState(false), [interim, setInterim] = useState(""), [problem, setProblem] = useState<SpeechProblem | null>(null);
  useEffect(() => { cb.current = onFinal; }, [onFinal]);
  useEffect(() => () => rec.current?.abort(), []);
  const start = useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { setProblem("unsupported"); return; }
    const r = new Ctor();
    r.lang = "bn-BD"; r.interimResults = true; r.continuous = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) cb.current(x[0].transcript.trim()); else live += x[0].transcript; }
      setInterim(live);
    };
    r.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") setProblem(e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied" : e.error === "network" ? "network" : "other"); };
    r.onend = () => { setListening(false); setInterim(""); };
    rec.current = r; setProblem(null);
    try { r.start(); setListening(true); } catch { setProblem("other"); }
  }, []);
  const stop = useCallback(() => rec.current?.stop(), []);
  return { listening, interim, problem, start, stop };
}
