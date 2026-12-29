"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import CategoryNav from "@/components/site/CategoryNav";
import GuestStepper from "@/components/site/GuestStepper";
import Icon from "@/components/site/Icon";
import Popover from "@/components/site/Popover";
import { Options, PlaceOptions, SearchField } from "@/components/site/SearchFields";
import StayCalendar from "@/components/site/StayCalendar";
import VillaCard from "@/components/site/VillaCard";
import { getUnavailableVillaIds } from "@/lib/api/villas-api";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { useGlide } from "@/lib/motion";
import { EMPTY_SEARCH, MOST_GUESTS, PriceBand, readSearch, SORTS, VillaSearch, writeSearch } from "@/lib/search-query";
import { guestCount, placeName, VillaSummary } from "@/lib/villas";
import { cardSizes } from "./card-rows";
import { BAND_LIMITS, filterVillas } from "./filter-villas";
import VillasMap from "./VillasMap";

type Panel = "place" | "dates" | "guests" | "price" | "sort";
type DateCheck = { key: string; ids: Set<string> | null }; // ids is null when the check failed

const NONE = new Set<string>();

export default function VillaBrowser({ villas }: { villas: VillaSummary[] }) {
  const i18n = useI18n();
  const { t } = i18n;
  const pathname = usePathname();
  const params = useSearchParams();
  const search = useMemo(() => readSearch(new URLSearchParams(params.toString())), [params]);

  const [open, setOpen] = useState<Panel | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  // A stay with only an arrival isn't a search yet, so it isn't in the address.
  const [arrival, setArrival] = useState("");
  const [check, setCheck] = useState<DateCheck | null>(null);

  const change = (part: Partial<VillaSearch>) => {
    window.history.replaceState(null, "", pathname + writeSearch({ ...search, ...part }));
  };
  const field = (name: Panel) => ({
    open: open === name,
    onOpenChange: (next: boolean) => {
      setOpen((now) => (next ? name : now === name ? null : now));
      if (!next && name === "dates") setArrival("");
    },
  });

  const datesKey = search.checkIn && `${search.checkIn} ${search.checkOut}`;
  useEffect(() => {
    if (!datesKey) return;
    const [from, to] = datesKey.split(" ");
    const request = new AbortController();
    getUnavailableVillaIds(from, to, request.signal)
      .then((ids) => setCheck({ key: datesKey, ids: new Set(ids) }))
      .catch(() => {
        if (!request.signal.aborted) setCheck({ key: datesKey, ids: null });
      });
    return () => request.abort();
  }, [datesKey]);

  const dateCheck = datesKey && check?.key === datesKey ? check : null;
  const checking = Boolean(datesKey) && !dateCheck;
  const unavailable = dateCheck?.ids ?? NONE;

  const shown = useMemo(() => filterVillas(villas, search, unavailable), [villas, search, unavailable]);
  const sizes = cardSizes(shown.length);
  const gridRef = useRef<HTMLUListElement>(null);
  useGlide(gridRef, shown.map((v) => v.id).join());
  const placeCount = new Set(villas.map((v) => v.place).filter(Boolean)).size;
  const isFiltered = writeSearch({ ...search, sort: "picks" }) !== "";

  const clear = () => {
    setArrival("");
    change({ ...EMPTY_SEARCH, sort: search.sort });
  };

  const bands: { value: PriceBand; label: string }[] = [
    { value: "", label: t("search.anyPrice") },
    { value: "low", label: t("search.under", { price: i18n.money(BAND_LIMITS.low) }) },
    { value: "mid", label: t("search.between", { from: i18n.money(BAND_LIMITS.low), to: i18n.money(BAND_LIMITS.high) }) },
    { value: "high", label: t("search.over", { price: i18n.money(BAND_LIMITS.high) }) },
  ];

  // Dates and group go along to the villa page.
  const { checkIn, checkOut, guests } = search;
  const villaQuery = writeSearch({ checkIn, checkOut, guests });

  return (
    <>
      <div className="vk-list-band">
        <h1>{t("list.title")}</h1>
        <p>
          {t("list.lead", { villas: i18n.plural("count.villa", "count.villas", villas.length), n: placeCount })}
        </p>
      </div>

      <div className="vk-search vk-list-search" role="search" aria-label={t("search.label")}>
        <SearchField
          {...field("place")}
          icon="pin"
          label={t("search.where")}
          value={search.place ? i18n.place(placeName(search.place)) : t("search.anywhere")}
          isSet={Boolean(search.place)}
        >
          <PlaceOptions selected={search.place} onSelect={(place) => { change({ place }); setOpen(null); }} />
        </SearchField>
        <SearchField
          {...field("dates")}
          icon="calendar"
          label={t("search.dates")}
          value={checkIn ? `${i18n.date(checkIn)} – ${i18n.date(checkOut)}` : t("search.addDates")}
          isSet={Boolean(checkIn)}
          wide
        >
          <StayCalendar
            stay={arrival ? { checkIn: arrival, checkOut: "" } : { checkIn, checkOut }}
            onChange={(stay) => {
              if (!stay.checkOut) return setArrival(stay.checkIn);
              setArrival("");
              change(stay);
              setOpen(null);
            }}
          />
          {checkIn && (
            <button type="button" className="vk-text-button" onClick={() => { setArrival(""); change({ checkIn: "", checkOut: "" }); }}>
              {t("calendar.clear")}
            </button>
          )}
        </SearchField>
        <SearchField
          {...field("guests")}
          icon="person"
          label={t("search.guests")}
          value={guests ? guestCount(guests, i18n) : t("search.addGuests")}
          isSet={guests > 0}
        >
          <GuestStepper
            value={guests}
            min={0}
            max={MOST_GUESTS}
            emptyLabel={t("list.anyGuests")}
            onChange={(next) => change({ guests: next })}
          />
        </SearchField>
        <SearchField
          {...field("price")}
          icon="tag"
          label={t("search.price")}
          value={bands.find((b) => b.value === search.price)!.label}
          isSet={Boolean(search.price)}
          align="right"
        >
          <Options options={bands} selected={search.price} onSelect={(price) => { change({ price }); setOpen(null); }} />
        </SearchField>
      </div>

      <CategoryNav selected={search.category} onSelect={(category) => change({ category })} />

      <section className="vk-list">
        <div className="vk-list-head">
          <div>
            <h2 aria-live="polite">
              {checking ? t("list.checking") : i18n.plural("count.villa", "count.villas", shown.length)}
            </h2>
            <p>
              {dateCheck && !dateCheck.ids ? t("list.datesFailed") : dateCheck ? t("list.noteDates") : t("list.note")}
            </p>
          </div>
          <div className="vk-list-tools">
            {isFiltered && <button type="button" className="vk-text-button" onClick={clear}>{t("list.clear")}</button>}
            <button type="button" className="vk-pill vk-pill-line" aria-expanded={mapOpen} onClick={() => setMapOpen(!mapOpen)}>
              <Icon name="map" size={20} />
              {t(mapOpen ? "list.hideMap" : "list.showMap")}
            </button>
            <Popover
              {...field("sort")}
              label={t("list.sort")}
              align="right"
              buttonClassName="vk-pill vk-pill-line"
              button={<>{t(`list.sort.${search.sort}`)}<Icon name="down" size={18} /></>}
            >
              <Options
                options={SORTS.map((value) => ({ value, label: t(`list.sort.${value}`) }))}
                selected={search.sort}
                onSelect={(sort) => { change({ sort }); setOpen(null); }}
              />
            </Popover>
          </div>
        </div>

        {mapOpen && (
          <VillasMap villas={shown} place={search.place} query={villaQuery} onPlace={(place) => change({ place })} />
        )}

        {shown.length > 0 ? (
          <ul ref={gridRef} className={`vk-list-grid${checking ? " vk-list-waiting" : ""}`}>
            {shown.map((villa, i) => (
              <li key={villa.id} className={`vk-list-${sizes[i]}`}>
                <VillaCard villa={villa} query={villaQuery} priority={i < 2} />
              </li>
            ))}
          </ul>
        ) : (
          <NothingFits villas={villas} search={search} unavailable={unavailable} onChange={change} onClear={clear} />
        )}
      </section>
    </>
  );
}

interface NothingFitsProps {
  villas: VillaSummary[];
  search: VillaSearch;
  unavailable: Set<string>;
  onChange: (part: Partial<VillaSearch>) => void;
  onClear: () => void;
}

/** Offers only the changes that really bring a villa back. */
function NothingFits({ villas, search, unavailable, onChange, onClear }: NothingFitsProps) {
  const { t } = useI18n();
  const changes: { label: string; part: Partial<VillaSearch>; isOn: boolean }[] = [
    { label: t("list.anyDates"), part: { checkIn: "", checkOut: "" }, isOn: Boolean(search.checkIn) },
    { label: t("list.anyGuests"), part: { guests: 0 }, isOn: search.guests > 0 },
    { label: t("search.anyPrice"), part: { price: "" }, isOn: Boolean(search.price) },
    { label: t("list.anyKind"), part: { category: "all" }, isOn: search.category !== "all" },
    { label: t("search.anywhere"), part: { place: "" }, isOn: Boolean(search.place) },
  ];
  const useful = changes.filter(
    ({ part, isOn }) => isOn && filterVillas(villas, { ...search, ...part }, "checkIn" in part ? NONE : unavailable).length > 0
  );
  return (
    <div className="vk-nothing">
      <h2>{t("list.none")}</h2>
      {useful.length > 0 && <p>{t("list.noneText")}</p>}
      <div>
        {useful.map(({ label, part }) => (
          <button key={label} type="button" className="vk-pill vk-pill-green" onClick={() => onChange(part)}>{label}</button>
        ))}
        <button type="button" className="vk-pill vk-pill-line" onClick={onClear}>{t("list.clear")}</button>
      </div>
    </div>
  );
}
