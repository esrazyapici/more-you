import { Text } from 'react-native';

import { Body, Card, Screen } from '@/components/ui';
import { type } from '@/constants/theme';
import { useStore } from '@/store/app-store';

export default function Privacy() {
  const { t } = useStore();
  const p = t.privacy;
  const sections = [
    [p.p1Title, p.p1],
    [p.p2Title, p.p2],
    [p.p3Title, p.p3],
    [p.p4Title, p.p4],
    [p.p5Title, p.p5],
  ];
  return (
    <Screen>
      {sections.map(([title, body]) => (
        <Card key={title}>
          <Text style={type.heading} accessibilityRole="header">
            {title}
          </Text>
          <Body>{body}</Body>
        </Card>
      ))}
    </Screen>
  );
}
