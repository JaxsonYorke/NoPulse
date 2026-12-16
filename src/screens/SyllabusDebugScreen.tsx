import { ComponentRef, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import GroupTitle from '../components/ui/GroupTitle';
import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { loadPdfBytes, toBase64 } from '../files/loadPdfBytes';
import { useCourseContent } from '../hooks/useCourseContent';
import { useCoursesData } from '../hooks/useCoursesData';
import { useTheme } from '../hooks/useTheme';
import { useTodayData } from '../hooks/useTodayData';
import { matchSyllabusToItems } from '../syllabus/matchSyllabusToItems';
import { parseSyllabusDates, SyllabusDate } from '../syllabus/parseSyllabusDates';
import { Course } from '../types/course';
import { formatHalifaxShortDate, formatHalifaxTime } from '../utils/halifaxTime';
import { listCourseFiles } from '../utils/listCourseFiles';
import { textSizes } from '../utils/theme';

// DEBUG ONLY (Profile shows its row only in a development build). Reads a course PDF on the phone, shows the text it finds,
// the dates parsed from it, and how they compare with Brightspace's, so the syllabus reader can be judged before anything uses
// it. Nothing is saved or sent anywhere.
const viewerUrl = 'file:///android_asset/pdfviewer/viewer.html';
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function showDate(date: SyllabusDate | null) {
  return date ? `${monthNames[date.month - 1]} ${date.day}${date.year ? `, ${date.year}` : ''}` : '–';
}

// Runs inside the viewer page (it already loads pdf.js). Text pieces on one row are joined in reading order; a wide gap becomes
// " | " so table columns stay apart.
function extractorScript(base64: string) {
  return `(async function () {
    try {
      var binary = atob(${JSON.stringify(base64)});
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      var pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      var lines = [];
      for (var n = 1; n <= pdf.numPages; n += 1) {
        var page = await pdf.getPage(n);
        var content = await page.getTextContent();
        var rows = [];
        content.items.forEach(function (item) {
          if (!item.str || !item.str.trim()) return;
          var y = item.transform[5];
          var row = rows.find(function (r) { return Math.abs(r.y - y) <= 3; });
          if (!row) { row = { y: y, parts: [] }; rows.push(row); }
          row.parts.push({ x: item.transform[4], w: item.width, s: item.str });
        });
        rows.sort(function (a, b) { return b.y - a.y; });
        rows.forEach(function (row) {
          row.parts.sort(function (a, b) { return a.x - b.x; });
          var text = '';
          row.parts.forEach(function (part, index) {
            if (index > 0) {
              var previous = row.parts[index - 1];
              var gap = part.x - (previous.x + previous.w);
              text += gap > 12 ? ' | ' : gap > 1 ? ' ' : '';
            }
            text += part.s;
          });
          lines.push(text);
        });
      }
      window.ReactNativeWebView.postMessage('text:' + JSON.stringify({ pages: pdf.numPages, lines: lines }));
    } catch (error) {
      window.ReactNativeWebView.postMessage('texterror:' + String((error && error.message) || error));
    }
  })(); true;`;
}

type Extracted = { pages: number; lines: string[] };

function CourseReader({ course }: { course: Course }) {
  const { colors } = useTheme();
  const { modules } = useCourseContent(course);
  const webView = useRef<ComponentRef<typeof WebView>>(null);
  const [isViewerReady, setIsViewerReady] = useState(false);
  const [chosenName, setChosenName] = useState('');
  const [status, setStatus] = useState('Pick a PDF.');
  const [extracted, setExtracted] = useState<Extracted | null>(null);
  const [showAllLines, setShowAllLines] = useState(false);

  const pdfs = useMemo(() => {
    const found = listCourseFiles(modules).filter((file) => file.extension === 'pdf');
    // Files that sound like a syllabus come first.
    return found.sort(
      (a, b) => Number(/syllab|outline|schedule/i.test(b.name)) - Number(/syllab|outline|schedule/i.test(a.name)),
    );
  }, [modules]);

  // Today's list with its 90-day Past group, so finished work can be compared too.
  const pastOptions = useMemo(() => ({ doneIds: new Set<string>() }), []);
  const today = useTodayData(pastOptions);
  const items = useMemo(
    () =>
      today.items.filter(
        (item) => item.course.id === course.id && (item.type === 'assignment' || item.type === 'quiz'),
      ),
    [today.items, course.id],
  );

  const entries = useMemo(() => (extracted ? parseSyllabusDates(extracted.lines) : []), [extracted]);
  const matches = useMemo(() => matchSyllabusToItems(entries, items), [entries, items]);

  async function readFile(file: { name: string; url: string }) {
    setChosenName(file.name);
    setExtracted(null);
    setStatus('Loading the file…');
    try {
      // Same as the Files tab: a path starting with / belongs to Brightspace. The kept copy (if any) is stored under the full URL.
      const url = file.url.startsWith('/') ? `${brightspaceBaseUrl}${file.url}` : file.url;
      const bytes = await loadPdfBytes(url, course.id);
      setStatus('Reading the text…');
      webView.current?.injectJavaScript(extractorScript(toBase64(bytes)));
    } catch (error) {
      setStatus(`Could not load it: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }

  const matched = matches.filter((match) => match.entry);
  const dueAgree = matches.filter((match) => match.dueAgrees === true).length;
  const dueDiffer = matches.filter((match) => match.dueAgrees === false).length;
  const small = { color: colors.muted, fontSize: textSizes.small };
  const body = { color: colors.text, fontSize: textSizes.medium };

  return (
    <View>
      <WebView
        ref={webView}
        source={{ uri: viewerUrl }}
        originWhitelist={['*']}
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        javaScriptEnabled
        style={styles.hiddenWebView}
        onMessage={(event) => {
          const data = event.nativeEvent.data;
          if (data === 'ready') setIsViewerReady(true);
          if (data.startsWith('text:')) {
            setExtracted(JSON.parse(data.slice(5)) as Extracted);
            setStatus('Done.');
          }
          if (data.startsWith('texterror:')) setStatus(`Could not read the text: ${data.slice(10)}`);
        }}
      />
      <GroupTitle label="PDF files in this course" />
      {pdfs.length === 0 ? <Text style={[small, styles.pad]}>No PDF files found in Content.</Text> : null}
      {pdfs.map((file) => (
        <Pressable
          key={file.id}
          accessibilityRole="button"
          disabled={!isViewerReady}
          onPress={() => void readFile(file)}
          style={[
            styles.row,
            {
              borderColor: colors.line,
              backgroundColor: chosenName === file.name ? colors.surfaceRaised : 'transparent',
            },
          ]}
        >
          <Text style={body}>{file.name}</Text>
          <Text style={small}>{file.folder}</Text>
        </Pressable>
      ))}
      <Text style={[small, styles.pad]}>{isViewerReady ? status : 'Starting the reader…'}</Text>

      {extracted ? (
        <>
          <GroupTitle label="Summary" />
          <Text style={[body, styles.pad]}>
            {`${chosenName}: ${extracted.pages} pages, ${extracted.lines.length} lines of text, ${entries.length} lines with dates.\n` +
              `${matched.length} of ${matches.length} Brightspace items found in it. Due date agrees: ${dueAgree}, differs: ${dueDiffer}.`}
          </Text>
          {extracted.lines.length === 0 ? (
            <Text style={[body, styles.pad]}>No text found. This is probably a scanned image, which needs OCR.</Text>
          ) : null}

          <GroupTitle label="Brightspace items vs the syllabus" />
          {matches.map((match) => (
            <View key={match.item.id} style={[styles.card, { borderColor: colors.line }]}>
              <Text style={[body, styles.bold]}>{match.item.title}</Text>
              <Text style={small}>
                {`Brightspace: opens ${match.item.startsAt ? formatHalifaxShortDate(match.item.startsAt) : '–'}, due ${formatHalifaxShortDate(match.item.dueAt)} ${formatHalifaxTime(match.item.dueAt)}`}
              </Text>
              {match.entry ? (
                <>
                  <Text
                    style={small}
                  >{`Syllabus line (${Math.round(match.score * 100)}% match): ${match.entry.line}`}</Text>
                  <Text style={small}>
                    {`Syllabus: opens ${showDate(match.syllabusAssigned)}${match.entry.isGuess ? ' (guess)' : ''}, due ${showDate(match.syllabusDue)}`}
                  </Text>
                  <Text
                    style={{
                      color: match.dueAgrees === false ? colors.danger : colors.text,
                      fontSize: textSizes.small,
                    }}
                  >
                    {`Due: ${match.dueAgrees === null ? 'syllabus silent' : match.dueAgrees ? 'agrees ✓' : 'DIFFERS ✗'}   Opens: ${match.startAgrees === null ? 'nothing to compare' : match.startAgrees ? 'agrees ✓' : 'differs ✗'}`}
                  </Text>
                </>
              ) : (
                <Text style={small}>{`Not found in the syllabus (best match ${Math.round(match.score * 100)}%).`}</Text>
              )}
            </View>
          ))}

          <GroupTitle label="Every line with a date" />
          {entries.map((entry, index) => (
            <View key={index} style={[styles.card, { borderColor: colors.line }]}>
              <Text style={body}>{entry.label || '(no label)'}</Text>
              <Text style={small}>
                {`${entry.dates.map(showDate).join(' → ')}  ·  ${entry.role}${entry.isGuess ? ' (guess)' : ''}`}
              </Text>
              <Text style={small}>{entry.line}</Text>
            </View>
          ))}

          <GroupTitle label="Extracted text" />
          <Text style={[small, styles.pad]}>
            {(showAllLines ? extracted.lines : extracted.lines.slice(0, 60)).join('\n')}
          </Text>
          {!showAllLines && extracted.lines.length > 60 ? (
            <Pressable accessibilityRole="button" onPress={() => setShowAllLines(true)} style={styles.pad}>
              <Text style={{ color: colors.accentInk, fontSize: textSizes.medium }}>
                Show all {extracted.lines.length} lines
              </Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

export default function SyllabusDebugScreen() {
  const { colors } = useTheme();
  const { courses } = useCoursesData();
  const pinned = courses.filter((course) => course.canOpen && !course.isPast && !course.isHidden && course.isPinned);
  const [chosenId, setChosenId] = useState('');
  const course = pinned.find((candidate) => candidate.id === chosenId) ?? pinned[0];

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Syllabus reader (debug)" />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={[styles.pad, { color: colors.muted, fontSize: textSizes.small }]}>
          Debug build only. Reads a course PDF on this phone and shows how well its dates match Brightspace. Nothing is
          saved or sent.
        </Text>
        <GroupTitle label="Course" />
        {pinned.map((candidate) => (
          <Pressable
            key={candidate.id}
            accessibilityRole="button"
            onPress={() => setChosenId(candidate.id)}
            style={[
              styles.row,
              {
                borderColor: colors.line,
                backgroundColor: course?.id === candidate.id ? colors.surfaceRaised : 'transparent',
              },
            ]}
          >
            <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{candidate.code}</Text>
          </Pressable>
        ))}
        {course ? <CourseReader key={course.id} course={course} /> : <Text style={styles.pad}>No pinned courses.</Text>}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  pad: { paddingHorizontal: 16, paddingVertical: 8 },
  row: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  card: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  bold: { fontWeight: '600' },
  hiddenWebView: { height: 1, width: 1, opacity: 0 },
});
