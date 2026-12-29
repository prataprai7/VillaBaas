"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import GuestStepper from "@/components/site/GuestStepper";
import Icon from "@/components/site/Icon";
import { PlaceOptions, SearchField } from "@/components/site/SearchFields";
import StayCalendar from "@/components/site/StayCalendar";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { leaveFor } from "@/lib/page-motion";
import { EMPTY_SEARCH, MOST_GUESTS, VillaSearch, writeSearch } from "@/lib/search-query";
import { guestCount, placeName } from "@/lib/villas";

type Field = "place" | "checkIn" | "checkOut" | "guests";

export default function HomeSearch() {
  const i18n = useI18n();
  const { t } = i18n;
  const router = useRouter();
  const [search, setSearch] = useState<VillaSearch>({ ...EMPTY_SEARCH, guests: 2 });
  const [open, setOpen] = useState<Field | null>(null);

  const change = (part: Partial<VillaSearch>) => setSearch((old) => ({ ...old, ...part }));
  const field = (name: Field) => ({
    open: open === name,
    // Closing one panel must not close another that has just been opened.
    onOpenChange: (next: boolean) => setOpen((now) => (next ? name : now === name ? null : now)),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    leaveFor("/villas");
    router.push(`/villas${writeSearch(search)}`);
  }

  const calendar = (
    <StayCalendar
      stay={search}
      onChange={(stay) => {
        change(stay);
        if (stay.checkOut) setOpen(null);
      }}
    />
  );

  return (
    <form className="vk-search" role="search" aria-label={t("search.label")} onSubmit={submit}>
      <SearchField
        {...field("place")}
        icon="pin"
        label={t("search.where")}
        value={search.place ? i18n.place(placeName(search.place)) : t("search.anywhere")}
        isSet={Boolean(search.place)}
      >
        <PlaceOptions
          selected={search.place}
          onSelect={(place) => {
            change({ place });
            setOpen(null);
          }}
        />
      </SearchField>
      <SearchField
        {...field("checkIn")}
        icon="calendar"
        label={t("search.checkIn")}
        value={search.checkIn ? i18n.date(search.checkIn) : t("search.addDates")}
        isSet={Boolean(search.checkIn)}
        wide
      >
        {calendar}
      </SearchField>
      <SearchField
        {...field("checkOut")}
        icon="calendar"
        label={t("search.checkOut")}
        value={search.checkOut ? i18n.date(search.checkOut) : t("search.addDates")}
        isSet={Boolean(search.checkOut)}
        wide
      >
        {calendar}
      </SearchField>
      <SearchField
        {...field("guests")}
        icon="person"
        label={t("search.guests")}
        value={guestCount(search.guests, i18n)}
        isSet
        align="right"
      >
        <GuestStepper value={search.guests} max={MOST_GUESTS} onChange={(guests) => change({ guests })} />
      </SearchField>
      <button type="submit" className="vk-pill vk-pill-red vk-search-go">
        <Icon name="search" size={22} />
        {t("search.label")}
      </button>
    </form>
  );
}
