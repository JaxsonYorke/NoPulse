import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from './src/api/queryClient';
import OfflinePill from './src/components/OfflinePill';
import { useSession } from './src/hooks/useSession';
import { Navigation } from './src/navigation/Navigation';
import SessionCheckScreen from './src/screens/SessionCheckScreen';

// A separate component so the session hook runs inside QueryClientProvider.
function AppContent() {
  const { status, recheck } = useSession();

  if (status === 'checking' || status === 'error') {
    return <SessionCheckScreen status={status} onTryAgain={recheck} />;
  }

  return <Navigation />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppContent />
        <OfflinePill />
        <StatusBar style="auto" />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
