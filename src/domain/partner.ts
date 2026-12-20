import type { AppState, Invite, Profile } from './types';

/** Bu cihazdaki başka profillerin, verilen profile bağlı ve geri alınmamış paylaşımları. */
export function sharesFor(state: AppState, profileId: string): { owner: Profile; invite: Invite }[] {
  const result: { owner: Profile; invite: Invite }[] = [];
  for (const owner of state.profiles) {
    if (owner.id === profileId) continue;
    for (const invite of owner.invites) {
      if (invite.profileId === profileId && !invite.revoked) result.push({ owner, invite });
    }
  }
  return result;
}
