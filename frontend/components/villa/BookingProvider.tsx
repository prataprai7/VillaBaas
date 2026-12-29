"use client";

import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import type { Stay } from "@/components/site/StayCalendar";
import { getTakenNights } from "@/lib/api/villas-api";
import { addDays, listNights, todayInNepal } from "@/lib/dates";
import { PricedVilla, priceStay, StayPrice } from "@/lib/pricing";

export interface BookableVilla extends PricedVilla {
  id: string;
  href: string;
  name: string;
  guests: number;
}

interface Booking {
  villa: BookableVilla;
  stay: Stay;
  setStay: (stay: Stay) => void;
  guests: number;
  setGuests: (guests: number) => void;
  taken: Set<string>;
  takenFailed: boolean;
  /** Price of the chosen stay, once both dates are chosen. */
  price: StayPrice | null;
}

const BookingContext = createContext<Booking | null>(null);
const NONE = new Set<string>();
const DAYS_AHEAD = 400;

interface Props {
  villa: BookableVilla;
  initialStay: Stay;
  initialGuests: number;
  children: ReactNode;
}

/** The dates and group chosen on a villa page, shared by the calendar and the booking card. */
export function BookingProvider({ villa, initialStay, initialGuests, children }: Props) {
  const [stay, setStay] = useState(initialStay);
  const [guests, setGuests] = useState(initialGuests);
  const [taken, setTaken] = useState(NONE);
  const [takenFailed, setTakenFailed] = useState(false);

  useEffect(() => {
    let current = true;
    const today = todayInNepal();
    getTakenNights(villa.id, today, addDays(today, DAYS_AHEAD))
      .then((nights) => {
        if (!current) return;
        const booked = new Set(nights);
        setTaken(booked);
        // Dates from a link may have been booked by someone else since.
        setStay((now) =>
          now.checkOut && listNights(now.checkIn, now.checkOut).some((night) => booked.has(night))
            ? { checkIn: "", checkOut: "" }
            : now
        );
      })
      .catch(() => current && setTakenFailed(true));
    return () => {
      current = false;
    };
  }, [villa.id]);

  const value = useMemo<Booking>(
    () => ({
      villa,
      stay,
      setStay,
      guests,
      setGuests,
      taken,
      takenFailed,
      price: stay.checkOut ? priceStay(villa, stay.checkIn, stay.checkOut, guests) : null,
    }),
    [villa, stay, guests, taken, takenFailed]
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking(): Booking {
  const value = useContext(BookingContext);
  if (!value) throw new Error("useBooking needs a BookingProvider above it");
  return value;
}
