import { StaticScreenProps } from '@react-navigation/native';
import { ScrollView, StyleSheet } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

type Props = StaticScreenProps<{ title: string; body: string; courseCode: string; postedLabel: string }>;

// One announcement in full. Links in the text are not tappable yet (they open in the phone's browser in a later step).
export default function AnnouncementScreen({ route }: Props) {
  const { colors } = useTheme();
  const { title, body, courseCode, postedLabel } = route.params;
  return (
    <ScreenContainer>
      <TopBar kind="pushed" title={courseCode} />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={{ color: colors.text, fontSize: textSizes.large, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{`${courseCode} · ${postedLabel}`}</Text>
        <Text selectable style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 22 }}>
          {body.trim() === '' ? 'This announcement has no text.' : body}
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10 },
});
