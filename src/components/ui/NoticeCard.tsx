import { StyleSheet, View } from 'react-native';
import Text from './Text';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';

type NoticeCardProps = { title: string; message: string; marginTop?: number };

// A bordered card with a bold line and a sentence under it (design: .notice-card).
export default function NoticeCard({ title, message, marginTop = 12 }: NoticeCardProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line, marginTop }]}>
      <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700', marginBottom: 2 }}>
        {title}
      </Text>
      <Text style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 0,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
});
