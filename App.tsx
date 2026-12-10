import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';

import { queryClient } from './src/api/queryClient';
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
    <QueryClientProvider client={queryClient}>
      <AppContent />
      <StatusBar style="auto" />
    </QueryClientProvider>
  );
}
