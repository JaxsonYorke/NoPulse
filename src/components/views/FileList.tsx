import { topicScreenFor } from '../../utils/topicScreenFor';
import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from '../ui/Text';

import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { useCourseContent } from '../../hooks/useCourseContent';
import { useSavedSetting } from '../../hooks/useSavedSetting';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { CourseFile, listCourseFiles } from '../../utils/listCourseFiles';
import { textSizes } from '../../utils/theme';
import { TileKind, topicKind } from '../../utils/topicKind';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import LongPressMenu from '../overlays/LongPressMenu';
import PopupMenu from '../overlays/Menu';
import { saveFileAndTell } from '../../files/saveFileToPhone';
import { Chip, ChipBar } from '../ui/Chip';
import FileTile from '../ui/FileTile';
import GroupTitle from '../ui/GroupTitle';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';
import TextButton from '../ui/TextButton';

// The Files tab of a course (design: CourseFilesScreen): every file found in its Content, in one list or grouped by module.
// Search by name, module or kind; chips for the kinds of file the course has; ⋯ sorts. Opening a file hands it to the topic
// viewer, and Android's web view starts a download for a file it cannot show. NOT built yet: sizes and dates (Brightspace's
// table of contents does not give them), keeping files on the phone ("On this phone"), Download everything, press and hold.
const views = ['list', 'modules'] as const;
type View_ = (typeof views)[number];
type Sort = 'content' | 'name';

function kindOf(file: CourseFile): { tile: TileKind; label: string } {
  return topicKind({
    id: file.id,
    title: file.name,
    isUnread: false,
    isBookmarked: false,
    isLocked: false,
    url: file.url,
  });
}

export default function FileList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, modules, refresh, isRefreshing } = useCourseContent(course);
  const files = useMemo(() => listCourseFiles(modules), [modules]);
  const { value: view, setValue: setView } = useSavedSetting<View_>('filesView', 'list', views);
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [sort, setSort] = useState<Sort>('content');

  const kinds = Array.from(new Set(files.map((file) => kindOf(file).label)));
  const searchText = query.trim().toLowerCase();
  const shown = files
    .filter(
      (file) =>
        (filter === 'All' || kindOf(file).label === filter) &&
        (!searchText || `${file.name} ${file.folder} ${kindOf(file).label}`.toLowerCase().includes(searchText)),
    )
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : 0));

  function open(file: CourseFile) {
    const url = file.url.startsWith('/') ? `${brightspaceBaseUrl}${file.url}` : file.url;
    navigation.navigate(topicScreenFor(url), { url, title: file.name, courseId: course.id });
  }

  function row(file: CourseFile) {
    const kind = kindOf(file);
    return (
      <LongPressMenu
        key={file.id}
        feedbackName="A file row"
        onPress={() => open(file)}
        liftedRadius={0}
        style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}
        menuItems={[
          {
            label: 'Download to the phone',
            icon: 'download',
            onPress: () => void saveFileAndTell(file.url, file.name, course.id),
          },
        ]}
      >
        <View style={styles.row}>
          <FileTile kind={kind.tile} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: colors.text, fontSize: textSizes.large, lineHeight: 21 }}>{file.name}</Text>
            <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
              {file.folder} · {kind.label}
            </Text>
          </View>
        </View>
      </LongPressMenu>
    );
  }

  function renderContent() {
    if (status === 'loading') return [0, 1, 2, 3].map((index) => <AnnouncementRowSkeleton key={index} index={index} />);
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the files"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (files.length === 0) {
      return (
        <CenteredMessage
          icon="assignment"
          title="No files"
          message="Files your instructor adds to the course will be listed here."
        />
      );
    }
    if (shown.length === 0) {
      return (
        <CenteredMessage title="" message={query ? `No files match "${query.trim()}".` : 'No files of this kind.'} />
      );
    }
    if (view === 'modules') {
      const groups = new Map<string, CourseFile[]>();
      shown.forEach((file) => groups.set(file.folder, [...(groups.get(file.folder) ?? []), file]));
      return Array.from(groups.entries()).map(([folder, inside]) => (
        <View key={folder}>
          <GroupTitle label={`${folder} · ${inside.length}`} />
          {inside.map(row)}
        </View>
      ));
    }
    return shown.map(row);
  }

  const isLive = status === 'ready' || status === 'offline';
  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {isLive ? (
        <>
          <View style={[styles.search, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
            <View style={[styles.searchBox, { backgroundColor: colors.surfaceRaised }]}>
              <Icon name="search" size={18} color={colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search files"
                placeholderTextColor={colors.muted}
                style={{ flex: 1, color: colors.text, fontSize: textSizes.medium, paddingVertical: 8 }}
              />
            </View>
          </View>
          <ChipBar
            trailing={
              <>
                <TextButton small label="View ▾" onPress={() => setIsViewMenuOpen(true)} />
                <IconButton label="Sort and more" icon="more" size={20} onPress={() => setIsMoreOpen(true)} />
              </>
            }
          >
            {['All', ...kinds].map((label) => (
              <Chip key={label} label={label} selected={filter === label} onPress={() => setFilter(label)} />
            ))}
          </ChipBar>
        </>
      ) : null}
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      >
        {renderContent()}
      </ScrollView>
      <PopupMenu
        low
        visible={isViewMenuOpen}
        onClose={() => setIsViewMenuOpen(false)}
        items={[
          { label: 'One list', checked: view === 'list', onPress: () => void setView('list') },
          { label: 'Grouped by module', checked: view === 'modules', onPress: () => void setView('modules') },
        ]}
      />
      <PopupMenu
        low
        visible={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        items={[
          { label: 'In course order', checked: sort === 'content', onPress: () => setSort('content') },
          { label: 'Name', checked: sort === 'name', onPress: () => setSort('name') },
          {
            label: 'Open in browser',
            icon: 'external',
            onPress: () => void Linking.openURL(`${brightspaceBaseUrl}/d2l/le/content/${course.id}/Home`),
          },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  search: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 999 },
});
