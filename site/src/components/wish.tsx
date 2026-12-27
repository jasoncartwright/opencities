"use client";
import { type FormEvent, useEffect, useState } from "react";
import { localeOf } from "@/lib/language";
import { type City, lookUp, nameOf, WISHES } from "@/lib/world";
import { useText } from "./text";

/** Below "Add Lisbon to the map": one email on the day a missing city is here. It shows only for a city that the list of the world's cities knows. */
export function Wish({ name, className = "" }: { name: string; className?: string }) {
  const { t, language } = useText(), [cities, setCities] = useState<City[]>([]), [picked, setPicked] = useState<City | null>(null), [email, setEmail] = useState(""), [state, setState] = useState<"ask" | "busy" | "sent" | "wrong" | "failed">("ask");
  useEffect(() => {
    if (!WISHES) return;
    let here = true;
    const timer = setTimeout(() => lookUp(name, language).then((found) => { if (here) { setCities(found); setPicked(null); setState("ask"); } }).catch(() => { if (here) setCities([]); }), 250);
    return () => { here = false; clearTimeout(timer); };
  }, [name, language]);
  const city = picked ?? cities[0];
  if (!WISHES || !city) return null;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setState("busy");
    const r = await fetch("/api/wishes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, city: city.id, language }) }).catch(() => null);
    setState(r?.ok ? "sent" : r?.status === 400 ? "wrong" : "failed");
  };
  const box = `ph-no-capture grid gap-2 px-3 py-3 text-[15px] leading-snug ${className}`;
  if (state === "sent") return <p role="status" className={box}>{t("wish.sent")}</p>;
  return (
    <form onSubmit={send} className={box}>
      <p className="font-semibold">{t("wish.ask", { city: city.name })}</p>
      {cities.length > 1 && (
        <select aria-label={city.name} value={city.id} onChange={(e) => setPicked(cities.find((c) => c.id === e.target.value) ?? null)} className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base">
          {cities.map((c) => <option key={c.id} value={c.id}>{[c.name, c.region, c.country && new Intl.DisplayNames(localeOf(language), { type: "region" }).of(c.country)].filter((x, i, all) => x && all.indexOf(x) === i).join(", ")}</option>)}
        </select>
      )}
      <div className="flex gap-2">
        <input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); if (state !== "busy") setState("ask"); }} placeholder={t("wish.email")} aria-label={t("wish.email")} className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base placeholder:text-muted" />
        <button disabled={state === "busy"} className="min-h-11 shrink-0 rounded-lg bg-ink px-4 font-semibold text-page disabled:opacity-60">{t("wish.tell")}</button>
      </div>
      <p role={state === "wrong" || state === "failed" ? "alert" : undefined}>{state === "wrong" || state === "failed" ? t(`wish.${state}`) : t("wish.promise", { city: city.name })}</p>
    </form>
  );
}

type Wanted = { city: string; name: string; people: number };
let known: Promise<Wanted[]> | null = null;
/** The cities that most people wait for, with a number for each. Pressing one leads to building it. Nothing shows while nobody waits. */
export function MostWanted({ most, onPick, className = "" }: { most: number; onPick: (name: string) => void; className?: string }) {
  const { t, language } = useText(), [all, setAll] = useState<(Wanted & { shown: string })[]>([]);
  useEffect(() => {
    if (!WISHES) return;
    let here = true;
    known ??= fetch("/api/wishes").then((r) => (r.ok ? r.json() : { wanted: [] })).then((a: { wanted: Wanted[] }) => a.wanted).catch(() => []);
    void known.then(async (list) => { const shown = await Promise.all(list.slice(0, most).map(async (w) => ({ ...w, shown: await nameOf(w.city, language) }))); if (here) setAll(shown); });
    return () => { here = false; };
  }, [most, language]);
  if (!all.length) return null;
  return (
    <section className={className}>
      <h2 className="label px-3 pt-2 pb-1 text-muted">{t("wish.wanted")}</h2>
      <ul>{all.map((w) => <li key={w.city}><button type="button" onClick={() => onPick(w.shown)} className="flex min-h-11 w-full items-center justify-between gap-4 rounded-lg px-3 text-start hover:bg-surface"><span className="min-w-0 truncate font-semibold">{w.shown}</span><span className="shrink-0 tabular-nums">{w.people}</span></button></li>)}</ul>
    </section>
  );
}
