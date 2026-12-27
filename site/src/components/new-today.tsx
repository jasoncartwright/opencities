"use client";
import { useEffect, useState } from "react";
import type { Listed } from "@/lib/brand";
import { newToday } from "@/lib/newest";
import { useText } from "./text";

/** One line that names the newest place and opens it. On a day without a new one, there is no line. Only the visitor's own clock knows which day it is, so it appears once the page is open. */
export function NewToday({ places, onGo }: { places: Listed[]; onGo: (p: Listed) => void }) {
  const { t } = useText(), [now, setNow] = useState<Date | null>(null), place = now && newToday(places, now);
  useEffect(() => setNow(new Date()), []);
  if (!place) return null;
  // The name goes in bold, wherever a language puts it.
  const [before, after] = t("home.new", { place: "\n" }).split("\n");
  return <button onClick={() => onGo(place)} className="-my-1 min-h-11 max-w-full justify-self-start truncate rounded-lg px-1 text-start text-[15px] underline-offset-4 hover:underline">{before}<b className="font-semibold">{place.name}</b>{after}</button>;
}
