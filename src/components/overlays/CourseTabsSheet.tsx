import { StyleSheet, View } from 'react-native';

import { CourseTab } from '../../hooks/useCourseTabLayout';
import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import IconButton from '../ui/IconButton';
import Text from '../ui/Text';
import TextButton from '../ui/TextButton';
import BottomSheet from './BottomSheet';

type CourseTabsSheetProps = {
  visible: boolean;
  shown: CourseTab[];
  hidden: CourseTab[];
  onChange: (shown: CourseTab[]) => void;
  onReset: () => void;
  onClose: () => void;
};

// Where the person moves, hides and brings back the tabs of a Course page (design: Rearrange this page, tabs only).
export default function CourseTabsSheet({ visible, shown, hidden, onChange, onReset, onClose }: CourseTabsSheetProps) {
  const { colors } = useTheme();

  function move(index: number, by: number) {
    const next = [...shown];
    const [tab] = next.splice(index, 1);
    next.splice(index + by, 0, tab);
    onChange(next);
  }

  return (
    <BottomSheet visible={visible} title="Rearrange tabs" onClose={onClose}>
      {shown.map((tab, index) => (
        <View key={tab} style={[styles.row, { borderBottomColor: colors.line }]}>
          <Text style={{ flex: 1, color: colors.text, fontSize: textSizes.medium }}>{tab}</Text>
          {index > 0 ? (
            <IconButton label={`Move ${tab} up`} icon="back" size={18} onPress={() => move(index, -1)} />
          ) : null}
          {index < shown.length - 1 ? (
            <IconButton label={`Move ${tab} down`} icon="forward" size={18} onPress={() => move(index, 1)} />
          ) : null}
          {tab !== 'Overview' ? (
            <TextButton small label="Hide" onPress={() => onChange(shown.filter((name) => name !== tab))} />
          ) : null}
        </View>
      ))}
      {hidden.map((tab) => (
        <View key={tab} style={[styles.row, { borderBottomColor: colors.line }]}>
          <Text style={{ flex: 1, color: colors.muted, fontSize: textSizes.medium }}>{tab} (hidden)</Text>
          <TextButton small label="Show" onPress={() => onChange([...shown, tab])} />
        </View>
      ))}
      <View style={styles.footer}>
        <TextButton label="Reset" onPress={onReset} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, borderBottomWidth: 1 },
  footer: { padding: 8, alignItems: 'flex-start' },
});
