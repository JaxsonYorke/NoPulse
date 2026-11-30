import { createStaticNavigation, StaticParamList } from '@react-navigation/native';

import { RootStack } from './RootStack';

export const Navigation = createStaticNavigation(RootStack);

// This makes route names type-checked everywhere (for example in navigation.navigate('Course')).
type RootStackParamList = StaticParamList<typeof RootStack>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
