import { createStaticNavigation, StaticParamList } from '@react-navigation/native';

import { useNavigationTheme } from '../hooks/useTheme';
import { RootStack } from './RootStack';

const StaticNavigation = createStaticNavigation(RootStack);

// A small wrapper so the navigator uses the design's colours (light and dark). App.tsx still renders <Navigation />.
export function Navigation() {
  return <StaticNavigation theme={useNavigationTheme()} />;
}

// This makes route names type-checked everywhere (for example in navigation.navigate('Course')).
type RootStackParamList = StaticParamList<typeof RootStack>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
