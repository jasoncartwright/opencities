"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useText } from "./text";
import { type Listed, plain, search, where } from "@/lib/brand";
import { nearPlaces } from "@/lib/find";
import { claimed, taken, useClaims } from "./claims";
import { MostWanted, Wish } from "./wish";
import { WISHES } from "@/lib/world";
import { type Find, type Here, type Target, useFinds } from "./finds";

type Row = { key: string; name: string; note: string; go: () => void; build?: boolean };
type Props = { places: Listed[]; place: Listed; /** The city on screen. */ here: Here; onPlace: (p: Listed) => void; onFind: (to: Target) => void; onAdd: (name: string) => void; className?: string };

export function Search({ places, place, here, onPlace, onFind, onAdd, className = "" }: Props) {
  const { t } = useText();
  const [query, setQuery] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(0), input = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null), list = useId(), claims = useClaims(places, open), finds = useFinds(query, places, place, here);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && input.current?.offsetParent) { e.preventDefault(); input.current.focus(); input.current.select(); } };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  // A press outside closes the list. Losing the focus to nothing doesn't: a button that turns off loses it, and Safari's buttons never take it.
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", press, true);
    return () => document.removeEventListener("pointerdown", press, true);
  }, [open]);
  const rows = useMemo<Row[]>(() => {
    const q = plain(query);
    if (!q) return [];
    const found = search(places, q), title = query.trim().replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase());
    const city = (p: Listed): Row => ({ key: p.id, name: p.name, note: p.kind === "park" ? (where(p) ? t("search.park", { where: where(p) }) : t("search.park.only")) : where(p), go: () => onPlace(p) });
    const spot = ({ target, ...r }: Find): Row => ({ ...r, go: () => onFind(target) });
    const rows = [
      ...found.slice(0, 5).map(city),
      ...finds.sure.map(spot),
      ...claimed(claims, q).slice(0, 3).map((c) => ({ key: c.url + c.name, name: c.name.split(",")[0], note: t("claims.by", { user: c.user }), go: () => { window.open(c.url, "_blank", "noopener"); } })),
      ...(found.length ? [] : nearPlaces(places, q).slice(0, 3).map(city)),
      ...finds.maybe.map(spot),
    ];
    const known = taken(claims, q) || found.some((p) => [p.name, p.english ?? ""].some((n) => plain(n) === q) || plain(`${p.name} ${p.region}`) === q) || rows.some((r) => plain(r.name) === q);
    return known || q.length < 3 ? rows : [...rows, { key: "build", name: t("search.add", { name: title }), note: t("search.build"), go: () => onAdd(title), build: true }];
  }, [t, query, places, finds, claims, onPlace, onFind, onAdd]);
  const choose = (r?: Row) => { if (!r) return; setQuery(""); setOpen(false); input.current?.blur(); r.go(); };
  const show = open && rows.length > 0, /* Someone may be building the city already. It is still missing, so the email is offered too. */ missing = rows.some((r) => r.build) || taken(claims, plain(query));
  useEffect(() => { if (show) document.getElementById(`${list}-${at}`)?.scrollIntoView({ block: "nearest" }); }, [show, at, list]);

  return (
    <div className={`ph-no-capture relative ${className}`} ref={box} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <svg className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-muted" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
      <input
        ref={input} type="text" role="combobox" aria-expanded={show} aria-controls={list} aria-activedescendant={show ? `${list}-${at}` : undefined} aria-label={t("search.all")} autoComplete="off" spellCheck={false}
        value={query} placeholder={t("search.hint")} onFocus={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setAt(0); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((n) => (n + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % Math.max(1, rows.length)); }
          else if (e.key === "Enter") choose(rows[at]);
          else if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
        }}
        className="min-h-11 w-full rounded-lg border border-line bg-surface ps-11 pe-14 text-[17px] placeholder:text-muted focus:bg-page"
      />
      <kbd className="label pointer-events-none absolute top-1/2 end-3 -translate-y-1/2 text-muted max-md:hidden">⌘K</kbd>
      {(show || (WISHES && open && !query)) && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 max-h-[70dvh] overflow-y-auto rounded-lg border border-line bg-page p-1.5 shadow-2xl empty:hidden">
        {!query && <MostWanted most={5} onPick={(name) => { setOpen(false); onAdd(name); }} />}
        {show && <ul id={list} role="listbox">
          {rows.map((r, i) => (
            <li key={r.key} id={`${list}-${i}`} role="option" aria-selected={i === at} onPointerDown={(e) => { e.preventDefault(); choose(r); }} onPointerMove={() => setAt(i)}
              className={`flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-1.5 ${r.build ? "bg-ink text-page" : i === at ? "bg-surface" : ""}`}>
              <span className="min-w-0 truncate font-semibold">{r.name}</span>
              <span className={`shrink-0 ${r.build ? "font-semibold" : "label max-w-[65%] truncate text-muted"}`}>{r.note}</span>
            </li>
          ))}
        </ul>}
        {show && missing && <Wish name={query.trim()} />}
        </div>
      )}
    </div>
  );
}
