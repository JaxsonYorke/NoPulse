import CookieManager from '@preeternal/react-native-cookie-manager';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { isSessionCheckScheduled, startSessionChecks, stopSessionChecks } from '../api/sessionCheckTask';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import GroupTitle from '../components/ui/GroupTitle';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import { clearSessionLog, readSessionLog } from '../db/sessionLog';
import { useTheme } from '../hooks/useTheme';
import { runSessionCheck } from '../repository/sessionCheckRepository';
import {
  idleGapMinutes,
  readSessionTest,
  SessionTestMode,
  startSessionTest,
  stopSessionTest,
} from '../repository/sessionTestRepository';
import { textSizes } from '../utils/theme';

// The hosts whose cookie names and expiry dates are listed (never their values).
const cookieHosts = [brightspaceBaseUrl, 'https://login.microsoftonline.com'];

function formatTime(milliseconds: number): string {
  const date = new Date(milliseconds);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getMonth() + 1}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Phase 3 testing page (decision 0024), reached from About. It measures how long the Dal session lasts and whether Android runs
// the background check. It only records times and yes/no results.
export default function SessionLogScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [isScheduled, setIsScheduled] = useState(false);
  const [cookieReport, setCookieReport] = useState<string[] | null>(null);
  const [test, setTest] = useState(readSessionTest);
  const [testMessage, setTestMessage] = useState('');
  // Refreshed every 30 seconds so a test that ends in the background shows up while this page is open.
  const log = useQuery({ queryKey: ['sessionLog'], queryFn: () => readSessionLog(150), refetchInterval: 30000 });

  useEffect(() => {
    isSessionCheckScheduled().then(setIsScheduled);
    const timer = setInterval(() => setTest(readSessionTest()), 30000);
    return () => clearInterval(timer);
  }, []);

  async function changeSchedule(shouldRun: boolean) {
    if (shouldRun) {
      await startSessionChecks();
    } else {
      await stopSessionChecks();
    }
    setIsScheduled(shouldRun);
  }

  async function beginTest(mode: SessionTestMode) {
    const hasStarted = await startSessionTest(mode);
    if (hasStarted) {
      // The test is driven by the background task, so make sure it is scheduled.
      await startSessionChecks();
      setIsScheduled(true);
      setTestMessage('');
    } else {
      setTestMessage('Not started: Brightspace did not say you are signed in. Sign in and try again.');
    }
    setTest(readSessionTest());
    await queryClient.invalidateQueries({ queryKey: ['sessionLog'] });
  }

  function endTest() {
    stopSessionTest();
    setTest(readSessionTest());
    setTestMessage('');
  }

  function describeTest(): string {
    if (!test) {
      return 'No test has been run.';
    }
    const name = test.mode === 'idle' ? 'Idle-timeout test' : 'Keep-alive test';
    if (test.finishedAt !== undefined) {
      return `${name} finished. ${test.outcome ?? ''}`;
    }
    const next = test.mode === 'idle' ? ` Next check after ${idleGapMinutes[test.gapIndex]} minutes of silence.` : '';
    return `${name} running since ${formatTime(test.startedAt)}.${next}`;
  }

  async function checkNow() {
    await runSessionCheck('manual');
    await queryClient.invalidateQueries({ queryKey: ['sessionLog'] });
  }

  async function showCookies() {
    const lines: string[] = [];
    for (const host of cookieHosts) {
      const cookies = await CookieManager.getAsArray(host);
      for (const cookie of cookies) {
        // Name and expiry only. The value is a login token and is never read out.
        lines.push(
          `${host.replace('https://', '')}  ${cookie.name}  ${cookie.expires ? cookie.expires : 'session cookie'}`,
        );
      }
    }
    setCookieReport(lines);
  }

  async function clearLog() {
    await clearSessionLog();
    await queryClient.invalidateQueries({ queryKey: ['sessionLog'] });
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Session log" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <Text style={[styles.note, { color: colors.muted }]}>
          For testing. Asks Brightspace &ldquo;who am I&rdquo; and records the time and the answer. Nothing else is
          saved.
        </Text>
        <SettingsRow
          label="Check every 15 minutes in the background"
          subLabel="Android decides the real time"
          right={<Switch value={isScheduled} onValueChange={changeSchedule} />}
        />
        <View style={styles.buttons}>
          <PrimaryButton label="Check now" onPress={checkNow} />
          <TextButton label="Cookie report" onPress={showCookies} />
          <TextButton label="Clear log" onPress={clearLog} />
        </View>
        {cookieReport ? (
          <View style={styles.block}>
            <Text style={{ color: colors.text, fontSize: textSizes.small, fontWeight: '700' }}>
              Cookie names and expiry (no values)
            </Text>
            {cookieReport.length === 0 ? (
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>None.</Text>
            ) : (
              cookieReport.map((line, index) => (
                <Text key={index} style={{ color: colors.text, fontSize: textSizes.small }}>
                  {line}
                </Text>
              ))
            )}
          </View>
        ) : null}
        <GroupTitle label="Session tests" />
        <View style={styles.block}>
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
            Start a test right after signing in, then leave the phone alone (charging overnight is fine) and do not open
            the app, because opening it counts as activity. Idle-timeout test: asks again after 15, 30, 60, 120 minutes
            and so on, until the session has ended. Keep-alive test: asks about every 15 minutes until it ends. When one
            ends you have to sign in again.
          </Text>
          <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{describeTest()}</Text>
          {testMessage ? <Text style={{ color: colors.danger, fontSize: textSizes.small }}>{testMessage}</Text> : null}
        </View>
        <View style={styles.buttons}>
          <PrimaryButton label="Idle-timeout test" onPress={() => beginTest('idle')} />
          <PrimaryButton label="Keep-alive test" onPress={() => beginTest('keepAlive')} />
        </View>
        <View style={styles.buttons}>
          <TextButton label="Stop and clear test" onPress={endTest} />
        </View>
        <GroupTitle label="Checks, newest first" />
        <Text style={[styles.header, { color: colors.muted }]}>
          time · source · result · min since check · min since signed in
        </Text>
        {(log.data ?? []).map((entry) => (
          <Text key={entry.id} style={[styles.row, { color: colors.text, borderColor: colors.line }]}>
            {formatTime(entry.checkedAt)} · {entry.source} · {entry.result} · {entry.minutesSinceLastCheck ?? '-'} ·{' '}
            {entry.minutesSinceLastSignedIn ?? '-'}
          </Text>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: { padding: 16, fontSize: textSizes.small },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16 },
  block: { paddingHorizontal: 16, paddingBottom: 8, gap: 2 },
  header: { paddingHorizontal: 16, paddingBottom: 4, fontSize: textSizes.small },
  row: { paddingHorizontal: 16, paddingVertical: 6, fontSize: textSizes.small, borderBottomWidth: 1 },
});
