"use client";

import Link from "next/link";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Photo from "@/components/site/Photo";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { describePrice, guestCount, PlaceKey, PLACES, VillaSummary } from "@/lib/villas";
import { heightOf } from "./height";
import type { CameraGoal, MapController, MapLabel } from "./map-controller";
import type { MapPoint, Terrain } from "./terrain-scene";
import "./map3d.css";

type Like = "" | "mtn" | "pool" | "afr" | "tree" | "fam" | "city" | "cozy";
const LIKES: Record<Like, MessageKey> = {
  "": "map.any",
  mtn: "map.mtn",
  pool: "map.pool",
  afr: "map.afr",
  tree: "map.tree",
  fam: "map.fam",
  city: "map.city",
  cozy: "map.cozy",
};
const NO_CHOICE = { like: "" as Like, place: "" as PlaceKey | "", guests: 2, villaId: "" };
const MOST_GUESTS = 18;

interface Props { villas: VillaSummary[] }

/** A villa that isn't on the map yet stands at the middle of its place. */
const pointOf = (terrain: Terrain, villa: VillaSummary): MapPoint | undefined =>
  (villa.slug && terrain.villas[villa.slug]) || (villa.place && terrain.places[villa.place]) || undefined;

export default function Map3D({ villas }: Props) {
  const i18n = useI18n();
  const { t } = i18n;
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const sunRef = useRef<HTMLLabelElement>(null);
  const cardsRef = useRef<HTMLUListElement>(null);
  const pinRefs = useRef(new Map<string, HTMLElement>());

  const [terrain, setTerrain] = useState<Terrain | null>(null);
  const [controller, setController] = useState<MapController | null>(null);
  const [failed, setFailed] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [night, setNight] = useState(false);
  const [hour, setHour] = useState(7);
  const [choice, setChoice] = useState(NO_CHOICE);

  // The map is big, so it only loads when the visitor gets near it.
  useEffect(() => {
    let current: MapController | null = null;
    let gone = false;

    async function load() {
      try {
        const [response, { MapController }] = await Promise.all([fetch("/map3d/terrain.json"), import("./map-controller")]);
        if (!response.ok) throw new Error(`Map data: ${response.status}`);
        const data: Terrain = await response.json();
        if (gone) return;
        current = new MapController(data, {
          box: boxRef.current!,
          avoid: [textRef.current!, sunRef.current!],
          cards: cardsRef.current!,
          onHour: setHour,
          onNight: setNight,
          onArrived: () => setArrived(true),
        });
        setTerrain(data);
        await current.start();
        if (!gone) setController(current);
      } catch (error) {
        if (gone) return;
        console.warn("The 3D map can't be shown, so a still picture is.", error);
        current?.destroy();
        setFailed(true);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: "1200px" }
    );
    observer.observe(boxRef.current!);
    return () => {
      gone = true;
      observer.disconnect();
      current?.destroy();
    };
  }, []);

  const fitting = useMemo(
    () =>
      villas.filter(
        (v) =>
          (!choice.place || v.place === choice.place) &&
          (!choice.like || v.categories.includes(choice.like)) &&
          v.guests >= choice.guests
      ),
    [villas, choice.place, choice.like, choice.guests]
  );
  const selected = fitting.find((v) => v.id === choice.villaId);
  const closePlace = selected?.place || choice.place;
  const places = PLACES.map((p) => ({ ...p, count: fitting.filter((v) => v.place === p.key).length })).filter((p) => p.count);

  // Point the camera at what was chosen.
  useEffect(() => {
    if (!controller || !terrain) return;
    controller.lookAt(findGoal(terrain, fitting, choice.place, selected));
  }, [controller, terrain, fitting, choice.place, selected]);

  // Tell the map which names to show. Runs after every draw of this component, because the pins may be new.
  useEffect(() => {
    if (!controller || !terrain) return;
    const labels: MapLabel[] = [];
    const add = (id: string, kind: MapLabel["kind"], point: { x: number; y: number; z: number }, visible: boolean, on = false) => {
      const element = pinRefs.current.get(id);
      if (element) labels.push({ id, kind, element, ...point, visible, selected: on });
    };
    const onLand = (p: MapPoint) => ({ x: p.x, y: heightOf(p.h), z: p.z });

    terrain.peaks.forEach((peak, i) => add(peak.name, "peak", controller.peakPoint(i), !closePlace));
    for (const place of places) add(place.key, "place", onLand(terrain.places[place.key]), place.key !== closePlace);
    for (const villa of fitting) {
      const point = pointOf(terrain, villa);
      if (point) add(villa.id, "villa", onLand(point), Boolean(closePlace) && villa.place === closePlace, villa.id === choice.villaId);
    }
    controller.setLabels(labels, Boolean(closePlace));
  });

  const pinRef = (id: string) => (element: HTMLElement | null) => {
    if (element) pinRefs.current.set(id, element);
    else pinRefs.current.delete(id);
  };
  const change = (part: Partial<typeof NO_CHOICE>) => setChoice((old) => ({ ...old, villaId: "", ...part }));

  function chooseVilla(villa: VillaSummary) {
    change({ villaId: villa.id === choice.villaId ? "" : villa.id });
    const cards = cardsRef.current;
    const card = cards?.querySelector<HTMLElement>(`[data-villa="${villa.id}"]`);
    if (cards && card) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      cards.scrollTo({
        left: card.offsetLeft - (cards.clientWidth - card.offsetWidth) / 2,
        behavior: calm ? "auto" : "smooth",
      });
    }
  }

  const result =
    fitting.length === 0
      ? t("map.fitNone")
      : fitting.length === villas.length && villas.length > 1
        ? t("map.openAll", { n: villas.length })
        : fitting.length === 1
          ? t("map.fitOne")
          : t("map.fitSome", { n: fitting.length });
  const isChanged = JSON.stringify(choice) !== JSON.stringify(NO_CHOICE);

  const likeSelect = (
    <Select label={t("map.like")} value={choice.like} onChange={(like) => change({ like: like as Like })}>
      {Object.entries(LIKES).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}
    </Select>
  );
  const placeSelect = (
    <Select label={t("search.where")} value={choice.place} onChange={(place) => change({ place: place as PlaceKey | "" })}>
      <option value="">{t("map.allNepal")}</option>
      {PLACES.map((p) => <option key={p.key} value={p.key}>{i18n.place(p.name)}</option>)}
    </Select>
  );
  const guestSelect = (
    <Select label={t("search.guests")} value={String(choice.guests)} onChange={(guests) => change({ guests: Number(guests) })}>
      {Array.from({ length: MOST_GUESTS }, (_, i) => <option key={i} value={i + 1}>{guestCount(i + 1, i18n)}</option>)}
    </Select>
  );

  const className = ["vk-map", !arrived && !failed && "vk-map-flying", night && "vk-map-night", failed && "vk-map-still"];

  return (
    <section className="vk-map-section">
      <div ref={boxRef} className={className.filter(Boolean).join(" ")} role="group" aria-label={t("map.canvas")}>
        <div className="vk-map-pins">
          {terrain?.peaks.map((peak) => (
            <div key={peak.name} ref={pinRef(peak.name)} className="vk-map-peak vk-map-hidden">
              {i18n.place(peak.name)}
              <small>{i18n.number(peak.h)} {i18n.lang === "ne" ? "मिटर" : "m"}</small>
            </div>
          ))}
          {places.map((place) => (
            <button key={place.key} ref={pinRef(place.key)} type="button" tabIndex={-1} className="vk-map-pin vk-map-hidden" onClick={() => change({ place: place.key })}>
              <b>
                {i18n.place(place.name)}
                {place.count > 1 && `, ${i18n.plural("count.villa", "count.villas", place.count)}`}
              </b>
            </button>
          ))}
          {fitting.map((villa) => (
            <button
              key={villa.id}
              ref={pinRef(villa.id)}
              type="button"
              tabIndex={-1}
              className={`vk-map-pin vk-map-hidden${villa.id === choice.villaId ? " vk-map-pin-on" : ""}`}
              onClick={() => chooseVilla(villa)}
            >
              <b>{i18n.villa(villa.name)}</b>
            </button>
          ))}
        </div>

        <div ref={textRef} className="vk-map-text">
          <h2>{t("map.title")}</h2>
          <p className="vk-map-question">
            {i18n.lang === "ne" ? (
              <>{placeSelect} {t("map.in")} {guestSelect} {t("map.for")} {likeSelect} {t("map.end")}</>
            ) : (
              <>{t("map.show")} {likeSelect} {t("map.in")} {placeSelect} {t("map.for")} <span>{guestSelect}{t("map.end")}</span></>
            )}
          </p>
          <p className="vk-map-result">
            <span aria-live="polite">{result}</span>
            {isChanged && <button type="button" onClick={() => setChoice(NO_CHOICE)}>{t("map.reset")}</button>}
          </p>
        </div>

        <label ref={sunRef} className="vk-map-sun">
          <span>{i18n.time(`${Math.floor(hour + 0.001)}:00`)}</span>
          <input
            type="range"
            min={5.5}
            max={20}
            step={0.1}
            value={hour}
            aria-label={t("map.time")}
            aria-valuetext={i18n.time(`${Math.floor(hour + 0.001)}:00`)}
            onChange={(event) => {
              const next = Number(event.target.value);
              setHour(next);
              controller?.setHour(next);
            }}
          />
        </label>

        <ul ref={cardsRef} className="vk-map-cards" aria-label={t("map.list")}>
          {fitting.map((villa) => {
            const price = describePrice(villa, i18n);
            return (
              <li key={villa.id} data-villa={villa.id} className={villa.id === choice.villaId ? "vk-map-card-on" : undefined}>
                <div className="vk-map-card-photo"><Photo src={villa.img} alt="" sizes="130px" /></div>
                <div>
                  <button type="button" aria-pressed={villa.id === choice.villaId} onClick={() => chooseVilla(villa)}>
                    {i18n.villa(villa.name)}
                  </button>
                  <p>{i18n.place(villa.area)}, {t("size.sleeps", { n: villa.guests }).toLowerCase()}</p>
                  <p><b>{price.amount}</b> {price.who}</p>
                  <Link href={villa.href} aria-label={`${t("home.seeVilla")}, ${i18n.villa(villa.name)}`}>{t("home.seeVilla")}</Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="vk-map-note">{!failed && t("map.drag")} {t("map.note")}</p>
    </section>
  );
}

function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {children}
    </select>
  );
}

function findGoal(terrain: Terrain, fitting: VillaSummary[], place: PlaceKey | "", selected?: VillaSummary): CameraGoal {
  const height = (point: MapPoint) => heightOf(point.h);
  const villaPoint = selected && pointOf(terrain, selected);
  if (villaPoint) {
    const { x, z } = villaPoint;
    const yaw = selected.place === "pokhara" ? 0.12 : -0.25;
    return { x, z, y: height(villaPoint), distance: 0.23, yaw, pitch: 0.36, shift: 1.3 };
  }
  if (place) {
    const point = terrain.places[place];
    const distance = place === "pokhara" ? 0.17 : 0.24;
    return { x: point.x, z: point.z, y: height(point), distance, yaw: 0.1, pitch: 0.42, shift: 1.3 };
  }
  if (fitting.length && fitting.every((v) => v.place === "pokhara")) {
    const { x, z } = terrain.places.pokhara;
    return { x, z, y: 0.03, distance: 0.3, yaw: 0.1, pitch: 0.42, shift: 1.3 };
  }
  return { x: -0.02, z: -0.02, y: 0.035, distance: 0.6, yaw: -0.02, pitch: 0.31, shift: 1 };
}
