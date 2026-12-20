import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Card, Field, Icon, Row, Screen, SectionTitle, Segmented, Small, Title } from '@/components/ui';
import { colors, space, type } from '@/constants/theme';
import { sharedCount } from '@/domain/share';
import type { Gender } from '@/domain/types';
import { format } from '@/i18n/translations';
import { confirmAction } from '@/lib/dialog';
import { useStore } from '@/store/app-store';

export default function Profiles() {
  const { t, state, profile, setActiveProfile, addProfile, deleteProfile } = useStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);

  const add = () => {
    if (!name.trim() || !gender) return;
    const id = addProfile(name, gender);
    setActiveProfile(id);
    setAdding(false);
    setName('');
    setGender(null);
  };

  return (
    <Screen safeTop>
      <Title subtitle={t.profiles.subtitle}>{t.profiles.title}</Title>

      {state.profiles.map((p) => {
        const active = p.id === profile?.id;
        return (
          <Card key={p.id} style={active ? { borderColor: colors.primary } : undefined}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: active ? colors.primarySoft : colors.cardMuted,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={[type.heading, { color: colors.primary }]}>{p.name.slice(0, 1).toLocaleUpperCase(t.locale)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={type.heading}>
                  {p.name}
                  {p.isOwner ? <Text style={type.small}>{`  · ${t.profiles.you}`}</Text> : null}
                </Text>
                <Small>{p.cycle ? t.profiles.cycleOn : t.profiles.cycleOff}</Small>
              </View>
              {active ? <Small style={{ color: colors.primary, fontWeight: '600' }}>{t.profiles.active}</Small> : null}
            </View>
            <Row>
              {!active ? (
                <Button label={t.profiles.makeActive} variant="secondary" compact onPress={() => setActiveProfile(p.id)} />
              ) : null}
              {!p.isOwner ? (
                <Button
                  label={t.profiles.delete}
                  variant="danger"
                  compact
                  onPress={() =>
                    confirmAction({
                      title: t.profiles.delete,
                      message: format(t.profiles.deleteConfirm, { name: p.name }),
                      confirmLabel: t.common.delete,
                      cancelLabel: t.common.cancel,
                      destructive: true,
                      onConfirm: () => deleteProfile(p.id),
                    })
                  }
                />
              ) : null}
            </Row>
          </Card>
        );
      })}

      {adding ? (
        <Card>
          <Text style={type.heading}>{t.profiles.addTitle}</Text>
          <Field label={t.onboarding.nameLabel} value={name} onChangeText={setName} autoCapitalize="words" maxLength={40} />
          <Segmented<Gender>
            options={[
              { value: 'female', label: t.onboarding.female },
              { value: 'male', label: t.onboarding.male },
            ]}
            value={gender}
            onChange={setGender}
          />
          <Row>
            <Button label={t.common.save} compact onPress={add} disabled={!name.trim() || !gender} />
            <Button label={t.common.cancel} variant="ghost" compact onPress={() => setAdding(false)} />
          </Row>
        </Card>
      ) : (
        <Button
          label={t.profiles.add}
          variant="secondary"
          icon={{ ios: 'plus', android: 'add', web: 'add' }}
          onPress={() => setAdding(true)}
        />
      )}

      {profile ? (
        <>
          <SectionTitle>{t.profiles.sharingTitle}</SectionTitle>
          <Small>{t.profiles.sharingSubtitle}</Small>
          <Card>
            {profile.invites.length === 0 ? <Small>{t.profiles.noInvites}</Small> : null}
            {profile.invites.map((i) => {
              const n = sharedCount(i.permissions);
              return (
                <Pressable
                  key={i.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/invite', params: { inviteId: i.id } })}
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space.md }}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.body}>{i.name}</Text>
                    <Small>
                      {i.revoked ? t.profiles.revoked : n ? format(t.profiles.sharedItems, { n }) : t.profiles.nothingShared}
                    </Small>
                  </View>
                  <Icon name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} color={colors.textSoft} size={18} />
                </Pressable>
              );
            })}
            <Button label={t.profiles.invite} onPress={() => router.push('/invite')} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
