import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useSyncExternalStore } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from '../components/ui/Text';

import GroupTitle from '../components/ui/GroupTitle';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenContainer from '../components/layout/ScreenContainer';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import {
  maxConcurrentRequests,
  maxRequestGapMs,
  minConcurrentRequests,
  minRequestGapMs,
} from '../api/requestQueueSettings';
import {
  clearRequestLog,
  readRequestLog,
  readRequestLogWriteError,
  subscribeRequestLogWriteError,
} from '../db/requestLog';
import { setRequestQueueSettings, useRequestQueueSettings } from '../hooks/useRequestQueueSettings';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

function formatTime(milliseconds: number): string {
  return new Date(milliseconds).toLocaleString();
}

export default function RequestLogScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const settings = useRequestQueueSettings();
  const [gapDraft, setGapDraft] = useState(String(settings.minGapMs));
  const [concurrentDraft, setConcurrentDraft] = useState(String(settings.maxConcurrent));
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [clearError, setClearError] = useState(false);
  const writeError = useSyncExternalStore(
    subscribeRequestLogWriteError,
    readRequestLogWriteError,
    readRequestLogWriteError,
  );
  const log = useQuery({
    queryKey: ['requestLog'],
    queryFn: () => readRequestLog(500),
    refetchInterval: 1500,
  });

  function applySettings() {
    const minGapMs = Number(gapDraft);
    const maxConcurrent = Number(concurrentDraft);
    if (!Number.isSafeInteger(minGapMs) || minGapMs < minRequestGapMs || minGapMs > maxRequestGapMs) {
      setSettingsError(`Enter a whole number from ${minRequestGapMs} to ${maxRequestGapMs} ms.`);
      return;
    }
    if (
      !Number.isSafeInteger(maxConcurrent) ||
      maxConcurrent < minConcurrentRequests ||
      maxConcurrent > maxConcurrentRequests
    ) {
      setSettingsError(`Enter a whole number from ${minConcurrentRequests} to ${maxConcurrentRequests}.`);
      return;
    }
    try {
      setRequestQueueSettings({ minGapMs, maxConcurrent });
      setSettingsError(null);
    } catch (error) {
      setSettingsError(error instanceof Error ? error.message : 'Queue limits could not be saved.');
    }
  }

  function confirmClearLog() {
    Alert.alert('Clear request log?', 'This removes the saved request history from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          void clearRequestLog()
            .then(() => queryClient.invalidateQueries({ queryKey: ['requestLog'] }))
            .then(() => setClearError(false))
            .catch(() => setClearError(true));
        },
      },
    ]);
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Request log" />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
          Request history stays in this person&apos;s local database. URLs, course/item IDs, cookies, tokens, headers
          and request or response bodies are not recorded. The newest 500 entries are kept.
        </Text>

        <GroupTitle label="Request limits" />
        <Text style={[styles.label, { color: colors.text }]}>Minimum gap between request starts (ms)</Text>
        <TextInput
          accessibilityLabel="Minimum request gap in milliseconds"
          value={gapDraft}
          onChangeText={setGapDraft}
          keyboardType="number-pad"
          selectTextOnFocus
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.text }]}
        />
        <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
          {minRequestGapMs}-{maxRequestGapMs} ms. Values below {minRequestGapMs} ms are not allowed.
        </Text>
        <Text style={[styles.label, { color: colors.text }]}>Maximum concurrent requests</Text>
        <TextInput
          accessibilityLabel="Maximum concurrent requests"
          value={concurrentDraft}
          onChangeText={setConcurrentDraft}
          keyboardType="number-pad"
          selectTextOnFocus
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.text }]}
        />
        <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
          {minConcurrentRequests}-{maxConcurrentRequests}. Values above {maxConcurrentRequests} are not allowed.
        </Text>
        {settingsError ? (
          <Text style={{ color: colors.danger, fontSize: textSizes.small }}>{settingsError}</Text>
        ) : null}
        <PrimaryButton label="Apply request limits" onPress={applySettings} />

        <GroupTitle label="Calls, newest first" />
        {writeError ? (
          <Text style={{ color: colors.danger, fontSize: textSizes.small }}>
            A request log entry could not be saved ({writeError}).
          </Text>
        ) : null}
        {clearError ? (
          <Text style={{ color: colors.danger, fontSize: textSizes.small }}>
            The request log could not be cleared from local storage.
          </Text>
        ) : null}
        {log.isError ? (
          <View>
            <Text style={{ color: colors.danger, fontSize: textSizes.small }}>
              The request log could not be read from local storage.
            </Text>
            <TextButton label="Try again" onPress={() => void log.refetch()} />
          </View>
        ) : log.data?.length ? (
          log.data.map((entry) => (
            <View key={entry.id} style={[styles.logEntry, { borderColor: colors.line }]}>
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{formatTime(entry.startedAt)}</Text>
              <Text style={{ color: colors.text, fontSize: textSizes.medium }}>
                {entry.method} {entry.label}
              </Text>
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
                {entry.status === null ? `No response · ${entry.errorType ?? 'unknown error'}` : `HTTP ${entry.status}`}
                {' · '}
                {entry.durationMs} ms
              </Text>
            </View>
          ))
        ) : (
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
            {log.isPending ? 'Loading request history…' : 'No requests logged yet.'}
          </Text>
        )}
        <TextButton label="Clear request log" onPress={confirmClearLog} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 8, paddingBottom: 48 },
  label: { fontSize: textSizes.medium, fontWeight: '600', marginTop: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: textSizes.medium },
  logEntry: { borderBottomWidth: 1, paddingVertical: 8, gap: 2 },
});
