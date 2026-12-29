import Image, { ImageProps } from "next/image";
import { resolveImageUrl } from "@/lib/api/villas-api";
import { OPTIMIZED_IMAGE_HOSTS } from "@/lib/image-hosts";

type Props = Omit<ImageProps, "src" | "alt" | "fill"> & { src: string; alt: string; sizes: string };

/** Fills its parent, which needs a size and `position: relative`. */
export default function Photo({ src, ...props }: Props) {
  // Pictures in public/ stay local. Villa pictures can be on the API or on another site.
  const isLocal = /^\/(landing|maps|map3d)\//.test(src);
  const url = isLocal ? src : resolveImageUrl(src);
  const optimize = isLocal || OPTIMIZED_IMAGE_HOSTS.some((host) => url.startsWith(`https://${host}/`));
  return <Image src={url} fill unoptimized={!optimize} {...props} />;
}
