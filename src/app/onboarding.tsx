import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Field, Screen, Segmented, Small, Title } from '@/components/ui';
import { space } from '@/constants/theme';
import type { Gender, Language } from '@/domain/types';
import { useStore } from '@/store/app-store';

type Step = 'language' | 'about' | 'cycle' | 'ready';

export default function Onboarding() {
  const { state, t, language, setLanguage, completeSetup, finishOnboarding, loadDemo } = useStore();
  const [step, setStep] = useState<Step>('language');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);

  if (state.setupDone) return <Redirect href="/" />;

  const goAbout = () => setStep('about');

  const saveAbout = () => {
    if (!gender || !name.trim()) return;
    completeSetup(name, gender);
    // Cinsiyet yalnızca hangi kurulum sorusunun gösterileceğini belirler; döngü takibi otomatik açılmaz.
    setStep(gender === 'female' ? 'cycle' : 'ready');
  };

  const finish = () => {
    finishOnboarding();
    router.replace('/');
  };

  return (
    <Screen safeTop>
      <Small style={{ marginTop: space.lg }}>More You</Small>

      {step === 'language' && (
        <>
          <Title subtitle={t.onboarding.languageSubtitle}>{t.onboarding.languageTitle}</Title>
          <Segmented<Language>
            options={[
              { value: 'tr', label: 'Türkçe' },
              { value: 'en', label: 'English' },
            ]}
            value={language}
            onChange={setLanguage}
          />
          <Button
            label={t.common.continue}
            onPress={() => {
              setLanguage(language);
              goAbout();
            }}
          />
          <Card muted style={{ marginTop: space.lg }}>
            <Small>{t.demo.hint}</Small>
            <Button
              label={t.demo.onboarding}
              variant="secondary"
              onPress={() => {
                setLanguage(language);
                loadDemo();
                router.replace('/');
              }}
            />
          </Card>
        </>
      )}

      {step === 'about' && (
        <>
          <Title subtitle={t.onboarding.genderSubtitle}>{t.onboarding.genderTitle}</Title>
          <Field
            label={t.onboarding.nameLabel}
            placeholder={t.onboarding.namePlaceholder}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            maxLength={40}
            returnKeyType="done"
          />
          <Segmented<Gender>
            options={[
              { value: 'female', label: t.onboarding.female },
              { value: 'male', label: t.onboarding.male },
            ]}
            value={gender}
            onChange={setGender}
          />
          <Button label={t.common.continue} onPress={saveAbout} disabled={!gender || !name.trim()} />
          <Button label={t.common.back} variant="ghost" onPress={() => setStep('language')} />
        </>
      )}

      {step === 'cycle' && (
        <>
          <Title subtitle={t.onboarding.cycleSubtitle}>{t.onboarding.cycleTitle}</Title>
          <View style={{ gap: space.sm }}>
            <Button
              label={t.onboarding.cycleYes}
              onPress={() => router.push({ pathname: '/cycle-setup', params: { onboarding: '1' } })}
            />
            <Button label={t.common.skip} variant="secondary" onPress={finish} />
          </View>
          <Card muted>
            <Small>{t.today.disclaimer}</Small>
          </Card>
        </>
      )}

      {step === 'ready' && (
        <>
          <Title subtitle={t.onboarding.partnerSubtitle}>{t.onboarding.partnerTitle}</Title>
          <View style={{ gap: space.sm }}>
            <Button label={t.onboarding.finish} onPress={finish} />
            <Button
              label={t.onboarding.invitePartner}
              variant="secondary"
              onPress={() => {
                finishOnboarding();
                router.replace('/');
                router.push('/invite');
              }}
            />
          </View>
          <Card muted>
            <Body>{t.profiles.sharingSubtitle}</Body>
          </Card>
        </>
      )}
    </Screen>
  );
}
