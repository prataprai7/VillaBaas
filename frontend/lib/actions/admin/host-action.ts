"use server";

import { revalidatePath } from "next/cache";
import { callTeamApi, runForTeam } from "@/lib/api/admin-server";

export interface VillaHost {
  name: string;
  email: string;
  phone: string;
  /** False until the host opened our link and chose a password. */
  active: boolean;
}

export interface LinkedHost {
  host: VillaHost;
  emailSent: boolean;
  /** Where the host chooses a password. Only for hosts who haven't yet. */
  invitePath?: string;
}

const pathOf = (villaId: string) => `/villas/${encodeURIComponent(villaId)}/host`;

export const getVillaHost = async (villaId: string) =>
  runForTeam((token) => callTeamApi<VillaHost | null>(token, pathOf(villaId)));

export const linkVillaHost = async (villaId: string, host: { name: string; email: string; phone: string }) => {
  const result = await runForTeam((token) => callTeamApi<LinkedHost>(token, pathOf(villaId), "PUT", host));
  if (result.ok) revalidatePath(`/admin/villas/${villaId}/edit`);
  return result;
};

export const unlinkVillaHost = async (villaId: string) => {
  const result = await runForTeam(async (token) => {
    await callTeamApi<null>(token, pathOf(villaId), "DELETE");
    return undefined;
  });
  if (result.ok) revalidatePath(`/admin/villas/${villaId}/edit`);
  return result;
};
