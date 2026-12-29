import Closing from "@/components/landing/Closing";
import FeaturedVillas from "@/components/landing/FeaturedVillas";
import FindOneThatFits from "@/components/landing/FindOneThatFits";
import Hero from "@/components/landing/Hero";
import HomeSearch from "@/components/landing/HomeSearch";
import InsideLavanya from "@/components/landing/InsideLavanya";
import PlacesSection from "@/components/landing/PlacesSection";
import Steps from "@/components/landing/Steps";
import Map3D from "@/components/map3d/Map3D";
import CategoryNav from "@/components/site/CategoryNav";
import Curtain from "@/components/site/Curtain";
import { fetchVillas } from "@/lib/api/villas-server";
import { getI18n } from "@/lib/i18n/server";
import { summarize } from "@/lib/villas";
import "@/components/landing/landing.css";

export default async function LandingPage() {
  const [villas, { t }] = await Promise.all([fetchVillas(), getI18n()]);
  const list = (villas ?? []).map(summarize);

  return (
    <>
      <Curtain />
      <Hero villas={list} />
      <HomeSearch />
      <CategoryNav selected="all" />
      {list.length > 0 ? (
        <>
          <FeaturedVillas villas={list} />
          <FindOneThatFits villas={list} />
          <PlacesSection villas={list} />
          <Map3D villas={list} />
          <InsideLavanya villas={list} />
        </>
      ) : (
        <p className="vk-unavailable">{t("home.unavailable")}</p>
      )}
      <Steps />
      <Closing />
    </>
  );
}
