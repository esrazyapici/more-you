import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share, Text, View } from 'react-native';

import { Body, Button, Card, Divider, Field, Screen, SectionTitle, Segmented, Small, SwitchRow } from '@/components/ui';
import { colors, space, type } from '@/constants/theme';
import { todayISO } from '@/domain/dates';
import { buildSummary, inviteMessage, sharedCount } from '@/domain/share';
import { SENSITIVE_SHARE_KEYS, SHARE_KEYS, emptyPermissions, type ShareKey, type SharePermissions } from '@/domain/types';
import { confirmAction } from '@/lib/dialog';
import { useStore } from '@/store/app-store';

const BASIC_KEYS = SHARE_KEYS.filter((k) => !SENSITIVE_SHARE_KEYS.includes(k));

export default function InviteScreen() {
  const { inviteId } = useLocalSearchParams<{ inviteId?: string }>();
  const { t, state, profile, createInvite, updateInvite, removeInvite } = useStore();
  const [currentId, setCurrentId] = useState<string | undefined>(inviteId);
  const [name, setName] = useState('');
  const [draft, setDraft] = useState<SharePermissions>(emptyPermissions);
  const [draftLink, setDraftLink] = useState<string>('');
  const [fallbackText, setFallbackText] = useState<string | null>(null);

  if (!profile) return null;
  const invite = profile.invites.find((i) => i.id === currentId);
  const permissions = invite ? invite.permissions : draft;

  const setPermission = (key: ShareKey, value: boolean) => {
    setFallbackText(null);
    const next = { ...permissions, [key]: value };
    if (invite) updateInvite(profile.id, invite.id, { permissions: next });
    else setDraft(next);
  };

  const share = async (message: string) => {
    setFallbackText(null);
    try {
      await Share.share({ message });
    } catch {
      // Paylaşım menüsü yoksa (ör. bazı masaüstü tarayıcılar) metni kopyalanabilir biçimde göster.
      setFallbackText(message);
    }
  };

  const create = () => {
    if (!name.trim()) return;
    const created = createInvite(profile.id, name, draft, draftLink || undefined);
    setCurrentId(created.id);
  };

  const otherProfiles = state.profiles.filter((p) => p.id !== profile.id);
  const enabledKeys = SHARE_KEYS.filter((k) => permissions[k] && !invite?.revoked);

  return (
    <Screen>
      <Small>{t.invite.subtitle}</Small>

      {invite ? (
        <Card>
          <Text style={type.heading}>{invite.name}</Text>
          <Small>
            {t.invite.code}: <Text style={{ fontWeight: '700', color: colors.text }}>{invite.code}</Text>
          </Small>
          {invite.revoked ? <Small style={{ color: '#A2453A' }}>{t.profiles.revoked}</Small> : null}
          <Button label={t.invite.sendInvite} icon={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }} onPress={() => share(inviteMessage(invite, t))} />
        </Card>
      ) : (
        <Field
          label={t.invite.nameLabel}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          maxLength={40}
        />
      )}

      {otherProfiles.length ? (
        <Card>
          <Text style={type.body}>{t.partner.linkLabel}</Text>
          <Small>{t.partner.linkHint}</Small>
          <Segmented<string>
            options={[{ value: '', label: t.partner.linkNone }, ...otherProfiles.map((p) => ({ value: p.id, label: p.name }))]}
            value={invite ? (invite.profileId ?? '') : draftLink}
            onChange={(v) => (invite ? updateInvite(profile.id, invite.id, { profileId: v || undefined }) : setDraftLink(v))}
          />
        </Card>
      ) : null}

      <SectionTitle>{t.invite.permissions}</SectionTitle>
      <Small>{t.invite.permissionsHint}</Small>
      <Card>
        {BASIC_KEYS.map((k) => (
          <SwitchRow
            key={k}
            label={t.invite.keys[k]}
            value={permissions[k]}
            onChange={(v) => setPermission(k, v)}
            disabled={invite?.revoked}
          />
        ))}
      </Card>

      <Card tone="primary">
        <Text style={type.heading}>{t.invite.sensitiveTitle}</Text>
        <Small style={{ color: colors.text }}>{t.invite.sensitiveHint}</Small>
        <Divider />
        {SENSITIVE_SHARE_KEYS.map((k) => (
          <SwitchRow
            key={k}
            label={t.invite.keys[k]}
            value={permissions[k]}
            onChange={(v) => setPermission(k, v)}
            disabled={invite?.revoked}
          />
        ))}
      </Card>

      <Card muted>
        <Text style={type.heading}>{t.invite.preview}</Text>
        {enabledKeys.length ? (
          enabledKeys.map((k) => <Body key={k}>• {t.invite.keys[k]}</Body>)
        ) : (
          <Small>{t.invite.previewEmpty}</Small>
        )}
        {permissions.supportReminders && !invite?.revoked ? <Small>{t.invite.supportExample}</Small> : null}
      </Card>

      {invite ? (
        <View style={{ gap: space.sm }}>
          <Button
            label={t.invite.shareSummary}
            variant="secondary"
            disabled={invite.revoked || sharedCount(invite.permissions) === 0}
            onPress={() => share(buildSummary(profile, invite, t, todayISO()))}
          />
          <Button
            label={invite.revoked ? t.invite.restore : t.invite.revoke}
            variant="secondary"
            onPress={() => {
              setFallbackText(null);
              updateInvite(profile.id, invite.id, { revoked: !invite.revoked });
            }}
          />
          <Button
            label={t.invite.remove}
            variant="danger"
            onPress={() =>
              confirmAction({
                title: t.invite.remove,
                message: invite.name,
                confirmLabel: t.common.delete,
                cancelLabel: t.common.cancel,
                destructive: true,
                onConfirm: () => {
                  removeInvite(profile.id, invite.id);
                  router.back();
                },
              })
            }
          />
        </View>
      ) : (
        <Button label={t.invite.create} onPress={create} disabled={!name.trim()} />
      )}

      {fallbackText ? (
        <Card>
          <Small>{t.invite.copyHint}</Small>
          <Text selectable style={[type.body, { backgroundColor: colors.cardMuted, padding: space.md, borderRadius: 10 }]}>
            {fallbackText}
          </Text>
        </Card>
      ) : null}

      <Card tone="warn">
        <Small style={{ color: colors.text }}>{t.invite.syncNote}</Small>
      </Card>
    </Screen>
  );
}
