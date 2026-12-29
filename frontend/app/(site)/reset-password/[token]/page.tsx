import type { Metadata } from "next";
import AuthPage from "@/components/auth/AuthPage";
import ResetForm from "@/components/auth/ResetForm";
import { getI18n } from "@/lib/i18n/server";

interface Props {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ for?: string | string[] }>;
}

const titleFor = async ({ searchParams }: Props) => {
  const isHost = (await searchParams).for === "host";
  return { isHost, title: (await getI18n()).t(isHost ? "reset.hostTitle" : "reset.title") };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title } = await titleFor(props);
  // The address holds a secret, so no other site may learn it.
  return { title, robots: { index: false }, referrer: "no-referrer" };
}

export default async function ResetPasswordPage(props: Props) {
  const [{ token }, { isHost, title }] = await Promise.all([props.params, titleFor(props)]);
  return (
    <AuthPage photo="pipal" title={title}>
      <ResetForm token={token} host={isHost} />
    </AuthPage>
  );
}
