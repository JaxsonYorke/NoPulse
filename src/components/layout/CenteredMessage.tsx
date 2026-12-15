import { StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import Icon, { IconName } from '../ui/Icon';
import PrimaryButton from '../ui/PrimaryButton';

type CenteredMessageProps = {
  title?: string;
  message: string;
  icon?: IconName;
  buttonLabel?: string;
  onButtonPress?: () => void;
};

// Used for the empty, error and "nothing of this kind" states.
export default function CenteredMessage({ title, message, icon, buttonLabel, onButtonPress }: CenteredMessageProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      {icon ? <Icon name={icon} size={40} color={colors.muted} /> : null}
      {title ? <Text style={[styles.title, { color: colors.text }]}>{title}</Text> : null}
      <Text style={[styles.message, { color: colors.muted }]}>{message}</Text>
      {buttonLabel && onButtonPress ? (
        <View style={styles.button}>
          <PrimaryButton label={buttonLabel} onPress={onButtonPress} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 56, paddingHorizontal: 32, alignItems: 'center' },
  title: { fontSize: textSizes.large, fontWeight: '700', marginTop: 12, marginBottom: 4, textAlign: 'center' },
  message: { fontSize: textSizes.medium, lineHeight: 21, textAlign: 'center' },
  button: { marginTop: 16 },
});
