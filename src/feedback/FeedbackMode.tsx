import * as Application from 'expo-application';
import { createContext, ReactNode, useContext, useRef, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BottomSheet from '../components/overlays/BottomSheet';
import Icon from '../components/ui/Icon';
import PrimaryButton from '../components/ui/PrimaryButton';
import Text from '../components/ui/Text';
import TextButton from '../components/ui/TextButton';
import { useTheme } from '../hooks/useTheme';
import { feedbackUrl } from '../utils/openFeedbackForm';
import { textSizes } from '../utils/theme';
import { findTargetAt, TargetRectangle } from './feedbackTargets';

type Mode = 'off' | 'intro' | 'pick' | 'comment' | 'ready';
type Comment = { screen: string; label: string; text: string };

const FeedbackModeContext = createContext<{ start: () => void }>({ start: () => {} });

// The speech bubble calls this to open the "how it works" pop-up.
export function useFeedbackMode() {
  return useContext(FeedbackModeContext);
}

// "Point at the thing you do not like, say why, and send it all at once" (design: FeedbackModeScreen). It wraps the whole
// navigator so the pointing layer can sit over whichever screen is in front.
export function FeedbackModeProvider({
  children,
  getScreenName,
  onGoToFeedbackScreen,
}: {
  children: ReactNode;
  // The name of the screen in front, for example "Today".
  getScreenName: () => string | undefined;
  onGoToFeedbackScreen: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('intro');
  const [isOpen, setIsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [picked, setPicked] = useState<{ screen: string; label: string } | null>(null);
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [highlight, setHighlight] = useState<TargetRectangle | null>(null);
  const touchCount = useRef(0);
  const lastLookAt = useRef(0);

  function currentScreen() {
    return getScreenName() ?? 'the app';
  }

  function goTo(next: Mode) {
    setMode(next);
    setIsSending(false);
  }

  function start() {
    setIsOpen(true);
    goTo('intro');
  }

  function stop() {
    setIsOpen(false);
    setComments([]);
    setPicked(null);
    setText('');
    setHighlight(null);
    goTo('off');
  }

  async function lookAt(pageX: number, pageY: number) {
    const count = (touchCount.current += 1);
    const target = await findTargetAt(pageX, pageY);
    if (count === touchCount.current) setHighlight(target);
    return target;
  }

  async function pickAt(pageX: number, pageY: number) {
    const target = await lookAt(pageX, pageY);
    const screen = currentScreen();
    setHighlight(null);
    setPicked({ screen, label: target ? target.name : `The whole ${screen} screen` });
    setText('');
    goTo('comment');
  }

  function addComment() {
    if (!picked) return;
    setComments([...comments, { ...picked, text: text.trim() || '(no text)' }]);
    setPicked(null);
    goTo('ready');
  }

  function openGitHub() {
    const body = comments
      .map((comment, index) => `${index + 1}. **${comment.screen}**: ${comment.label}\n   ${comment.text}`)
      .join('\n\n');
    void Linking.openURL(
      feedbackUrl({
        kind: 'bug',
        includePhoneDetails: true,
        screenName: comments[0]?.screen,
        text: `${body}\n\n(App ${Application.nativeApplicationVersion ?? '1.0.0'})`,
      }),
    );
    stop();
  }

  const isPicking = isOpen && mode === 'pick';
  const pillBottom = insets.bottom + 72;

  return (
    <FeedbackModeContext.Provider value={{ start }}>
      <View style={styles.fill}>
        {children}
        {isPicking ? (
          <View
            style={StyleSheet.absoluteFill}
            onStartShouldSetResponder={() => true}
            onResponderGrant={(event) => void lookAt(event.nativeEvent.pageX, event.nativeEvent.pageY)}
            onResponderMove={(event) => {
              // Measuring every piece is work, so while a finger drags it only looks about ten times a second.
              const now = Date.now();
              if (now - lastLookAt.current < 100) return;
              lastLookAt.current = now;
              void lookAt(event.nativeEvent.pageX, event.nativeEvent.pageY);
            }}
            onResponderRelease={(event) => void pickAt(event.nativeEvent.pageX, event.nativeEvent.pageY)}
          >
            {highlight ? (
              <View
                pointerEvents="none"
                style={[
                  styles.outline,
                  {
                    left: highlight.x,
                    top: highlight.y,
                    width: highlight.width,
                    height: highlight.height,
                    borderColor: colors.accentInk,
                  },
                ]}
              />
            ) : null}
          </View>
        ) : null}
        {isOpen && (mode === 'pick' || mode === 'ready') ? (
          <View style={[styles.pill, { bottom: pillBottom }]}>
            {mode === 'pick' ? (
              <>
                <Text style={styles.pillText}>Tap what you want to comment on</Text>
                {comments.length > 0 ? (
                  <PillButton label={`Send ${comments.length}`} isGo onPress={() => goTo('ready')} />
                ) : null}
                <PillButton
                  label={comments.length > 0 ? 'Done' : 'Cancel'}
                  onPress={() => (comments.length > 0 ? goTo('ready') : stop())}
                />
              </>
            ) : (
              <>
                <Text style={styles.pillText}>
                  {comments.length} comment{comments.length === 1 ? '' : 's'}
                </Text>
                <PillButton label="Add another" onPress={() => goTo('pick')} />
                <PillButton label="Send" isGo onPress={() => setIsSending(true)} />
              </>
            )}
          </View>
        ) : null}
        <Modal
          visible={isOpen && mode === 'intro'}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={stop}
        >
          <View style={[styles.scrim, { backgroundColor: colors.overlay }]}>
            <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={stop} />
            <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={stop} style={styles.close}>
                <Icon name="close" size={20} color={colors.muted} />
              </Pressable>
              <Text style={[styles.dialogTitle, { color: colors.text }]}>Here&apos;s how to give feedback</Text>
              {[
                ['Press ', 'Start', '.'],
                ['', 'Tap anything', ' in the app that you want to comment on.'],
                ['Say what is wrong, or what you would like instead.'],
                ['Add as many as you like, then ', 'send them all at once', '.'],
              ].map((parts, index) => (
                <Text key={index} style={[styles.step, { color: colors.text }]}>
                  {index + 1}.{' '}
                  {parts.map((part, partIndex) => (
                    <Text key={partIndex} style={partIndex === 1 ? { fontWeight: '700' } : undefined}>
                      {part}
                    </Text>
                  ))}
                </Text>
              ))}
              <View style={styles.dialogActions}>
                <TextButton
                  label="Write it myself"
                  onPress={() => {
                    stop();
                    onGoToFeedbackScreen();
                  }}
                />
                <PrimaryButton label="Start" onPress={() => goTo('pick')} />
              </View>
            </View>
          </View>
        </Modal>
        <BottomSheet
          visible={isOpen && mode === 'comment'}
          title={`About: ${picked?.label ?? ''}`}
          onClose={() => {
            setPicked(null);
            goTo('pick');
          }}
        >
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="What is wrong, or what would you like instead?"
            placeholderTextColor={colors.muted}
            style={[
              styles.input,
              { backgroundColor: colors.surfaceRaised, borderColor: colors.line, color: colors.text },
            ]}
          />
          <Text style={[styles.note, { color: colors.muted }]}>
            The app records the screen and what you tapped, never your grades or names.
          </Text>
          <View style={styles.sheetActions}>
            <TextButton
              label="Cancel"
              onPress={() => {
                setPicked(null);
                goTo('pick');
              }}
            />
            <PrimaryButton label="Add comment" onPress={addComment} />
          </View>
        </BottomSheet>
        <BottomSheet
          visible={isOpen && mode === 'ready' && isSending}
          title={`Send ${comments.length} comment${comments.length === 1 ? '' : 's'}`}
          onClose={() => setIsSending(false)}
        >
          {comments.map((comment, index) => (
            <View key={index} style={styles.commentRow}>
              <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}>{comment.label}</Text>
              <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{comment.text}</Text>
            </View>
          ))}
          <Text style={[styles.note, { color: colors.muted, marginTop: 4 }]}>
            No screenshot is included, because it could show your grades or course names and GitHub pages are public.
          </Text>
          <View style={styles.sheetActions}>
            <TextButton label="Cancel" onPress={() => setIsSending(false)} />
            <PrimaryButton label="Open GitHub" onPress={openGitHub} />
          </View>
        </BottomSheet>
      </View>
    </FeedbackModeContext.Provider>
  );
}

function PillButton({ label, onPress, isGo = false }: { label: string; onPress: () => void; isGo?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.pillButton, { backgroundColor: isGo ? colors.accent : 'rgba(255, 255, 255, 0.16)' }]}
    >
      <Text style={{ color: isGo ? colors.accentText : '#ffffff', fontWeight: '700', fontSize: textSizes.small }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  outline: { position: 'absolute', borderWidth: 2, borderStyle: 'dashed' },
  pill: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '94%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#242424',
    borderRadius: 26,
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
    elevation: 8,
  },
  pillText: { color: '#ffffff', fontSize: textSizes.medium, fontWeight: '600', flexShrink: 1, lineHeight: 20 },
  pillButton: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 320, borderRadius: 18, paddingTop: 18, paddingBottom: 16, paddingHorizontal: 20 },
  close: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogTitle: { fontSize: textSizes.large, fontWeight: '700', marginBottom: 10, marginRight: 32 },
  step: { fontSize: textSizes.medium, lineHeight: 21, marginBottom: 6, paddingLeft: 4 },
  dialogActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  input: { margin: 16, marginBottom: 8, padding: 10, borderWidth: 1, borderRadius: 10, fontSize: textSizes.medium },
  note: { paddingHorizontal: 16, fontSize: textSizes.small, marginBottom: 8 },
  sheetActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  commentRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 2 },
});
