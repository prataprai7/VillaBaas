import { getI18n } from "@/lib/i18n/server";

type TextProps = { x: number; y: number; children: string };
const Text = ({ x, y, children }: TextProps) => <text x={x} y={y}>{children}</text>;

/** A label that runs up along a narrow balcony. */
const SideText = ({ children }: { children: string }) => (
  <text x={368} y={139} transform="rotate(-90 368 139)">{children}</text>
);

function Bed({ x, y, width }: { x: number; y: number; width: number }) {
  const pillows = width > 50 ? 2 : 1;
  const pillow = (width - 6 * (pillows + 1)) / pillows;
  return (
    <g className="vk-plan-bed">
      <rect x={x} y={y} width={width} height={74} rx={6} />
      {Array.from({ length: pillows }, (_, i) => (
        <rect key={i} className="vk-plan-pillow" x={x + 6 + i * (pillow + 6)} y={y + 6} width={pillow} height={16} rx={4} />
      ))}
    </g>
  );
}

/** Both floors of Pipal Tree Mountain Villa, drawn from the owner's plan. */
export default async function PipalFloorPlan() {
  const { t } = await getI18n();
  return (
    <section className="vk-villa-part">
      <h2>{t("villa.sleep")}</h2>
      <div className="vk-plans">
        <div>
          <h3>{t("plan.ground")}</h3>
          <svg viewBox="0 0 394 330" role="img" aria-label={t("plan.ground")}>
            <rect className="vk-plan-deck" pathLength={1} x={344} y={64} width={40} height={150} />
            <rect className="vk-plan-room" pathLength={1} x={20} y={20} width={324} height={234} />
            <path className="vk-plan-wall" pathLength={1} d="M214 20V126H254M254 20V254M254 156H344" />
            <g className="vk-plan-furniture">
              <rect x={34} y={30} width={166} height={22} rx={4} />
              <rect x={40} y={128} width={22} height={60} rx={6} />
              <rect x={76} y={140} width={34} height={34} rx={17} />
              <rect x={156} y={134} width={62} height={46} rx={5} />
              <rect x={162} y={122} width={18} height={8} rx={3} />
              <rect x={194} y={122} width={18} height={8} rx={3} />
              <rect x={162} y={184} width={18} height={8} rx={3} />
              <rect x={194} y={184} width={18} height={8} rx={3} />
            </g>
            <Bed x={268} y={34} width={64} />
            <rect className="vk-plan-pool" x={66} y={272} width={232} height={46} rx={8} />
            <Text x={117} y={78}>{t("plan.kitchen")}</Text>
            <Text x={78} y={216}>{t("plan.living")}</Text>
            <Text x={187} y={216}>{t("plan.dining")}</Text>
            <Text x={234} y={72}>{t("plan.bath")}</Text>
            <Text x={299} y={130}>{t("plan.queen")}</Text>
            <Text x={299} y={206}>{t("plan.view1")}</Text>
            <Text x={299} y={222}>{t("plan.view2")}</Text>
            <SideText>{t("plan.lakeDeck")}</SideText>
            <Text x={182} y={300}>{t("plan.pool")}</Text>
          </svg>
        </div>
        <div>
          <h3>{t("plan.first")}</h3>
          <svg viewBox="0 0 394 330" role="img" aria-label={t("plan.first")}>
            <rect className="vk-plan-deck" pathLength={1} x={344} y={64} width={40} height={150} />
            <rect className="vk-plan-deck" pathLength={1} x={120} y={254} width={124} height={40} />
            <rect className="vk-plan-room" pathLength={1} x={20} y={20} width={324} height={234} />
            <rect className="vk-plan-deck" pathLength={1} x={212} y={156} width={132} height={34} />
            <path className="vk-plan-wall" pathLength={1} d="M172 20V126H212M212 20V156" />
            <Bed x={246} y={34} width={64} />
            <Bed x={50} y={122} width={34} />
            <Bed x={98} y={122} width={34} />
            <Text x={192} y={72}>{t("plan.bath")}</Text>
            <Text x={278} y={132}>{t("plan.queen")}</Text>
            <Text x={278} y={178}>{t("plan.mountainBalcony")}</Text>
            <Text x={91} y={218}>{t("plan.loft")}</Text>
            <SideText>{t("plan.lakeBalcony")}</SideText>
            <Text x={182} y={279}>{t("plan.mountainDeck")}</Text>
          </svg>
        </div>
      </div>
      <p className="vk-note">{t("villa.planNote")}</p>
    </section>
  );
}
