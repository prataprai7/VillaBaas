import type { SVGProps } from "react";

const PATHS = {
  "pin": (
    <>
      <path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  "calendar": (
    <>
      <rect x="4" y="5.5" width="16" height="15" rx="1.5" />
      <path d="M4 10.5h16M8.5 3v4M15.5 3v4" />
    </>
  ),
  "person": (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5" />
    </>
  ),
  "tag": (
    <>
      <path d="M4 12.5V5a1 1 0 0 1 1-1h7.500L20.5 12L12.5 20Z" />
      <circle cx="8.5" cy="8.5" r="1.3" />
    </>
  ),
  "search": (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  "arrow": (
    <>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </>
  ),
  "left": (
    <>
      <path d="M14.5 6L8.5 12L14.5 18" />
    </>
  ),
  "right": (
    <>
      <path d="M9.5 6L15.5 12L9.5 18" />
    </>
  ),
  "down": (
    <>
      <path d="M6 9.500L12 15.500L18 9.5" />
    </>
  ),
  "minus": (
    <>
      <path d="M6 12H18" />
    </>
  ),
  "plus": (
    <>
      <path d="M6 12H18M12 6V18" />
    </>
  ),
  "close": (
    <>
      <path d="M6.5 6.500L17.5 17.500M17.5 6.500L6.5 17.5" />
    </>
  ),
  "menu": (
    <>
      <path d="M4 8H20M4 16H20" />
    </>
  ),
  "map": (
    <>
      <path d="M3.5 6.500L9 4L15 6.500L20.5 4V17.500L15 20L9 17.500L3.5 20ZM9 4V17.500M15 6.500V20" />
    </>
  ),
  "share": (
    <>
      <path d="M12 15V4M8 7.5L12 3.5L16 7.5M5 12.5V20H19V12.5" />
    </>
  ),
  "moon": (
    <>
      <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5A8 8 0 1 0 19.5 14.2Z" />
    </>
  ),
  "sun": (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 3V5M12 19V21M3 12H5M19 12H21M5.6 5.6L7 7M17 17L18.4 18.4M18.4 5.6L17 7M7 17L5.6 18.4" />
    </>
  ),
  "pool": (
    <>
      <path d="M8 15V6a2 2 0 0 1 4 0M16 15V6a2 2 0 0 1 4 0M8 9h8M8 12.5h8M3 18c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1" />
    </>
  ),
  "pot": (
    <>
      <path d="M5 10H19V17A2.5 2.5 0 0 1 16.5 19.5H7.5A2.5 2.5 0 0 1 5 17ZM2.5 11.5H5M19 11.5H21.5M9 7V4.5M12 7V3.5M15 7V4.5" />
    </>
  ),
  "sofa": (
    <>
      <path d="M5 11V8A2.5 2.5 0 0 1 7.5 5.5H16.5A2.5 2.5 0 0 1 19 8V11M3 12.5A1.7 1.7 0 0 1 6.5 12.5V14.5H17.5V12.5A1.7 1.7 0 0 1 21 12.5V18H3ZM5.5 18V20M18.5 18V20" />
    </>
  ),
  "shield": (
    <>
      <path d="M12 3.5L19 6V11.5C19 16 16 19 12 20.5C8 19 5 16 5 11.5V6ZM9 12L11.3 14.3L15.3 10" />
    </>
  ),
  "cat-all": (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
    </>
  ),
  "cat-mtn": (
    <>
      <path d="M2.5 19L9 6.500L15.5 19ZM12.5 13L15.5 8L21.5 19H15.5" />
    </>
  ),
  "cat-afr": (
    <>
      <path d="M12 3L3.5 20.500M12 3L20.5 20.500M5.5 20.500H18.500M7.5 12.500H16.500M12 20.500V16.5" />
    </>
  ),
  "cat-tree": (
    <>
      <path d="M8.5 4L4 11H6L3 16H14L11 11H13ZM8.5 16V21M15.5 7L17 5L21 11H19L21.5 16H16.500M17.5 16V21" />
    </>
  ),
  "cat-fam": (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <circle cx="17" cy="9.5" r="2.5" />
      <path d="M17.5 14.500c2.3.3 4 2.2 4 5" />
    </>
  ),
  "cat-city": (
    <>
      <path d="M4 20.500V5H13V20.500M13 10H20V20.500M2.5 20.500H21.500M7 9H10M7 12.500H10M7 16H10M16 13.500H17M16 17H17" />
    </>
  ),
  "cat-cozy": (
    <>
      <path d="M4 11.500L12 4.500L20 11.500M6 10V20H18V10M12 17.500S9 15.8 9 13.900A1.5 1.5 0 0 1 12 13.500A1.5 1.5 0 0 1 15 13.900C15 15.8 12 17.5 12 17.500Z" />
    </>
  ),
  "tick": (
    <>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </>
  ),
  "clock": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12L15 14" />
    </>
  ),
  "phone": (
    <>
      <path d="M6.5 3.5H9.5L11 8L9 9.5A11 11 0 0 0 14.5 15L16 13L20.5 14.5V17.5A3 3 0 0 1 17.5 20.5A14 14 0 0 1 3.5 6.5A3 3 0 0 1 6.5 3.5Z" />
    </>
  ),
  "wallet": (
    <>
      <path d="M4 7.5H18.5V19H4ZM4 7.5L15.5 4.5V7.5M18.5 11.5H14.5V15H18.5" />
    </>
  ),
  "bank": (
    <>
      <path d="M4 9.5L12 4.5L20 9.5ZM6 9.5V17M10 9.5V17M14 9.5V17M18 9.5V17M4 19.5H20" />
    </>
  ),
  "card": (
    <>
      <path d="M3.5 6H20.5V18H3.5ZM3.5 10H20.5M7 14.5H10.5" />
    </>
  ),
  "transfer": (
    <>
      <path d="M4 8.5H19M15.5 5L19 8.5L15.5 12M20 15.5H5M8.5 12L5 15.5L8.5 19" />
    </>
  ),
  "eye": (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      <path d="M4.5 4.5L19.5 19.5" />
    </>
  ),
  "message": (
    <>
      <path d="M4 5H20V16.500H11L7 20V16.500H4Z" />
    </>
  ),
  "log-out": (
    <>
      <path d="M13.5 4.500H5V19.500H13.500M10 12H20.500M16.500 8L20.500 12L16.500 16" />
    </>
  ),
  "mail": (
    <>
      <path d="M3.5 6H20.5V18.5H3.5ZM3.5 7L12 13.5L20.5 7" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;

interface Props extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

/** Line icons on a 24 px grid. They are decoration: the text or label beside them says what they mean. */
export default function Icon({ name, size = 24, ...props }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {PATHS[name]}
    </svg>
  );
}

export function StarIcon({ size = 16 }: { size?: number }) {
  return (
    <svg className="vk-star" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.7L12 17.6l-5.9 3.2 1.2-6.7L2.5 9.5l6.6-.9z" />
    </svg>
  );
}
