import { topicScreenFor } from '../../utils/topicScreenFor';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from '../ui/Text';

import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { useCourseContent } from '../../hooks/useCourseContent';
import { useSavedSetting } from '../../hooks/useSavedSetting';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { ContentModule, ContentTopic } from '../../types/courseContent';
import { formatHalifaxShortDate } from '../../utils/halifaxTime';
import { textSizes } from '../../utils/theme';
import { topicKind } from '../../utils/topicKind';
import LongPressMenu from '../overlays/LongPressMenu';
import PopupMenu from '../overlays/Menu';
import { saveFileAndTell } from '../../files/saveFileToPhone';
import BottomSheet from '../overlays/BottomSheet';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import { Chip, ChipBar } from '../ui/Chip';
import FileTile from '../ui/FileTile';
import GroupTitle from '../ui/GroupTitle';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';
import TextButton from '../ui/TextButton';

// The Content tab of a course (design: CourseContentScreen): sections that hold topics, and sections inside sections, shown
// the way the person chooses (View menu, kept on the phone): A open in place, B one section at a time, C sliding strips,
// D pickers with arrows. Filters: All, New, Has a due date. The magnifier searches every section.
const views = ['list', 'section', 'strips', 'pickers'] as const;
type View_ = (typeof views)[number];
const viewLabels: Record<View_, string> = {
  list: 'List, sections open in place',
  section: 'List, one section at a time',
  strips: 'Sliding strips of sections',
  pickers: 'Section pickers with arrows',
};
type Filter = 'all' | 'new' | 'due';

// Only a file that sits on Brightspace (by its extension) can be saved; pages, links to other sites and quizzes cannot.
function isDownloadable(tile: string, url: string) {
  return (
    ['pdf', 'sld', 'doc', 'xls', 'img', 'vid'].includes(tile) &&
    (url.startsWith('/') || url.startsWith(brightspaceBaseUrl))
  );
}

function openTopic(topic: ContentTopic, open: (url: string, title: string) => void) {
  if (!topic.url || topic.isLocked) return;
  if (/^https?:\/\//i.test(topic.url) && !topic.url.startsWith(brightspaceBaseUrl)) {
    void Linking.openURL(topic.url);
    return;
  }
  open(topic.url.startsWith('/') ? `${brightspaceBaseUrl}${topic.url}` : topic.url, topic.title);
}

// Every topic in a section and the sections inside it, each with the section it sits in.
function allTopics(module: ContentModule): { module: ContentModule; topic: ContentTopic }[] {
  return [...module.topics.map((topic) => ({ module, topic })), ...module.modules.flatMap((inner) => allTopics(inner))];
}

export default function ContentList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, modules, refresh, isRefreshing } = useCourseContent(course);
  const { value: view, setValue: setView } = useSavedSetting<View_>('contentView', 'list', views);
  const [filter, setFilter] = useState<Filter>('all');
  const [isSearching, setIsSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // View A: sections the person opened or closed (the first at the top starts open), or all at once.
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  // View B: the sections walked into. Views C and D: the chosen section at each level.
  const [path, setPath] = useState<string[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [sheetLevel, setSheetLevel] = useState<number | null>(null);

  const keep = (topic: ContentTopic) =>
    filter === 'all' || (filter === 'new' && topic.isUnread) || (filter === 'due' && topic.endsAt !== undefined);
  const matchesFilter = (module: ContentModule) => allTopics(module).some((entry) => keep(entry.topic));
  const searchText = query.trim().toLowerCase();

  function openThis(topic: ContentTopic) {
    openTopic(topic, (url, title) => navigation.navigate(topicScreenFor(url), { url, title, courseId: course.id }));
  }

  function topicRow(topic: ContentTopic, where?: string) {
    const kind = topicKind(topic);
    const sub = [where, kind.label, topic.endsAt !== undefined ? `Due ${formatHalifaxShortDate(topic.endsAt)}` : '']
      .filter(Boolean)
      .join(' · ');
    return (
      <LongPressMenu
        key={topic.id}
        feedbackName="A content topic"
        onPress={() => openThis(topic)}
        liftedRadius={0}
        style={{ borderBottomWidth: 1, borderBottomColor: colors.line, opacity: topic.isLocked ? 0.6 : 1 }}
        menuItems={
          topic.url && !topic.isLocked && isDownloadable(kind.tile, topic.url)
            ? [
                {
                  label: 'Download to the phone',
                  icon: 'download',
                  onPress: () => void saveFileAndTell(topic.url ?? '', topic.title, course.id),
                },
              ]
            : [{ label: 'Open', onPress: () => openThis(topic) }]
        }
      >
        <View style={styles.topic}>
          <FileTile kind={kind.tile} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: colors.text, fontSize: textSizes.large, lineHeight: 21 }}>{topic.title}</Text>
            <Text numberOfLines={2} style={{ color: colors.muted, fontSize: textSizes.small }}>
              {sub}
            </Text>
          </View>
          {topic.isLocked ? (
            <Pill icon="lock" label="Locked" />
          ) : topic.isUnread ? (
            <Pill tone="new" label="New" />
          ) : null}
        </View>
      </LongPressMenu>
    );
  }

  function box(topics: ContentTopic[], indent = 0) {
    const shown = topics.filter(keep);
    if (shown.length === 0) return null;
    return (
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line, marginLeft: indent }]}>
        {shown.map((topic) => topicRow(topic))}
      </View>
    );
  }

  function sectionHead(module: ContentModule, depth: number, isOpen: boolean | null, onPress: () => void) {
    const count = allTopics(module).filter((entry) => keep(entry.topic)).length;
    const newCount = allTopics(module).filter((entry) => entry.topic.isUnread).length;
    const locked = module.topics.length > 0 && module.topics.every((topic) => topic.isLocked);
    return (
      <Pressable
        key={`head-${module.id}`}
        accessibilityRole="button"
        accessibilityState={isOpen === null ? undefined : { expanded: isOpen }}
        onPress={onPress}
        style={[
          styles.head,
          { backgroundColor: colors.surface, borderBottomColor: colors.line, paddingLeft: 16 + depth * 18 },
        ]}
      >
        {isOpen !== null ? (
          <View style={{ transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }}>
            <Icon name="forward" size={18} color={colors.muted} />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: colors.text, fontSize: textSizes.large, fontWeight: '700' }}>{module.title}</Text>
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
            {count} {count === 1 ? 'topic' : 'topics'}
            {module.modules.length ? ` · ${module.modules.length} sections` : ''}
          </Text>
        </View>
        {locked ? <Pill icon="lock" label="Locked" /> : newCount ? <Pill tone="new" label={`${newCount} new`} /> : null}
        {isOpen === null ? <Icon name="forward" size={18} color={colors.muted} /> : null}
      </Pressable>
    );
  }

  // View A
  function renderOpen(module: ContentModule, depth: number, isFirst: boolean): React.ReactNode {
    if (!matchesFilter(module)) return null;
    const isOpen = openIds[module.id] ?? isFirst;
    return (
      <View key={module.id}>
        {sectionHead(module, depth, isOpen, () => setOpenIds((current) => ({ ...current, [module.id]: !isOpen })))}
        {isOpen ? (
          <>
            {box(module.topics, depth * 18)}
            {module.modules.map((inner) => renderOpen(inner, depth + 1, false))}
          </>
        ) : null}
      </View>
    );
  }

  function findModule(list: ContentModule[], id: string): ContentModule | null {
    for (const module of list) {
      if (module.id === id) return module;
      const inner = findModule(module.modules, id);
      if (inner) return inner;
    }
    return null;
  }

  // The chosen section at each level; anything not chosen yet is the first one.
  const chain: { siblings: ContentModule[]; index: number; module: ContentModule }[] = [];
  for (let siblings = modules, level = 0; siblings.length > 0; level++) {
    const index = Math.min(selected[level] ?? 0, siblings.length - 1);
    chain.push({ siblings, index, module: siblings[index] });
    siblings = siblings[index].modules;
  }
  function choose(level: number, index: number) {
    setSelected((current) => [...current.slice(0, level), index]);
    setSheetLevel(null);
  }

  function renderBody(): React.ReactNode {
    if (searchText) {
      const hits = modules
        .flatMap((module) => allTopics(module))
        .filter(
          (entry) =>
            keep(entry.topic) &&
            `${entry.topic.title} ${topicKind(entry.topic).label} ${entry.module.title}`
              .toLowerCase()
              .includes(searchText),
        );
      if (hits.length === 0) {
        return <CenteredMessage title="No results" message={`Nothing in this course matches "${query.trim()}".`} />;
      }
      return (
        <>
          <GroupTitle label={`${hits.length} result${hits.length === 1 ? '' : 's'}`} />
          <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            {hits.map((entry) => topicRow(entry.topic, entry.module.title))}
          </View>
        </>
      );
    }
    if (view === 'section') {
      const current = path.length ? findModule(modules, path[path.length - 1]) : null;
      const kids = current ? current.modules : modules;
      return (
        <>
          {current ? (
            <>
              <Pressable accessibilityRole="button" onPress={() => setPath(path.slice(0, -1))} style={styles.crumb}>
                <Icon name="back" size={16} color={colors.accentInk} />
                <Text style={{ color: colors.accentInk, fontWeight: '600', fontSize: textSizes.medium }}>
                  {path.length > 1 ? (findModule(modules, path[path.length - 2])?.title ?? 'Content') : 'Content'}
                </Text>
              </Pressable>
              <Text style={[styles.title, { color: colors.text }]}>{current.title}</Text>
            </>
          ) : null}
          {kids
            .filter(matchesFilter)
            .map((module) => sectionHead(module, 0, null, () => setPath([...path, module.id])))}
          {current && current.topics.some(keep) ? (
            <>
              <GroupTitle label="In this section" />
              {box(current.topics)}
            </>
          ) : null}
        </>
      );
    }
    if (view === 'strips' || view === 'pickers') {
      const last = chain[chain.length - 1];
      const nodes = chain
        .map((entry) => entry.module)
        .filter((node, i, all) => i === all.length - 1 || node.topics.length);
      const sections = nodes.map((node) => {
        const shown = node.topics.filter(keep);
        if (shown.length === 0) return null;
        return (
          <View key={node.id}>
            {nodes.length > 1 ? <GroupTitle label={node.title} /> : null}
            {box(node.topics)}
          </View>
        );
      });
      return (
        <>
          <Text style={[styles.title, { color: colors.text }]}>{last.module.title}</Text>
          {sections.some(Boolean) ? (
            sections
          ) : (
            <CenteredMessage title="" message="Nothing in this section matches the filter." />
          )}
        </>
      );
    }
    const rendered = modules.map((module, index) => renderOpen(module, 0, index === 0)).filter(Boolean);
    return rendered.length ? rendered : <CenteredMessage title="" message="Nothing matches this filter." />;
  }

  function renderContent() {
    if (status === 'loading') {
      return [0, 1, 2, 3, 4].map((index) => <AnnouncementRowSkeleton key={index} index={index} />);
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the content"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (modules.length === 0) {
      return (
        <CenteredMessage
          icon="courses"
          title="No content yet"
          message="Your instructor has not added anything to this course. Check back later."
        />
      );
    }
    return renderBody();
  }

  const isLive = status === 'ready' || status === 'offline';
  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {isLive ? (
        <ChipBar
          trailing={
            <>
              <IconButton
                label="Search this course"
                icon="search"
                size={20}
                onPress={() => {
                  setIsSearching(!isSearching);
                  setQuery('');
                }}
              />
              <TextButton small label="View ▾" onPress={() => setIsMenuOpen(true)} />
            </>
          }
        >
          <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="New" selected={filter === 'new'} onPress={() => setFilter('new')} />
          <Chip label="Has a due date" selected={filter === 'due'} onPress={() => setFilter('due')} />
        </ChipBar>
      ) : null}
      {isLive && isSearching ? (
        <View style={[styles.search, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="Search this course"
            placeholderTextColor={colors.muted}
            style={{ color: colors.text, fontSize: textSizes.medium, paddingVertical: 8 }}
          />
        </View>
      ) : null}
      {isLive && !searchText && view === 'strips'
        ? chain.map((entry, level) => (
            <ScrollView
              key={level}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={[styles.strip, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
            >
              {entry.siblings.map((node, index) => (
                <Pressable
                  key={node.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: index === entry.index }}
                  onPress={() => choose(level, index)}
                  style={[
                    styles.stripTab,
                    { borderBottomColor: index === entry.index ? colors.accent : 'transparent' },
                  ]}
                >
                  <Text
                    style={{
                      color: index === entry.index ? colors.accentInk : colors.muted,
                      fontSize: textSizes.medium,
                      fontWeight: '600',
                    }}
                  >
                    {node.title.split(':')[0]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ))
        : null}
      {isLive && !searchText && view === 'pickers'
        ? chain.map((entry, level) => (
            <View
              key={level}
              style={[styles.picker, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
            >
              <IconButton
                label="Previous section"
                size={18}
                onPress={() => entry.index > 0 && choose(level, entry.index - 1)}
              >
                <Icon name="back" size={18} color={entry.index === 0 ? colors.line : colors.text} />
              </IconButton>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSheetLevel(level)}
                style={[styles.pickerName, { backgroundColor: colors.surfaceRaised, borderColor: colors.line }]}
              >
                <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700', fontSize: textSizes.medium }}>
                  {entry.module.title} ▾
                </Text>
              </Pressable>
              <IconButton
                label="Next section"
                size={18}
                onPress={() => entry.index < entry.siblings.length - 1 && choose(level, entry.index + 1)}
              >
                <Icon
                  name="forward"
                  size={18}
                  color={entry.index === entry.siblings.length - 1 ? colors.line : colors.text}
                />
              </IconButton>
            </View>
          ))
        : null}
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      >
        {renderContent()}
        <View style={{ height: 16 }} />
      </ScrollView>
      <PopupMenu
        low
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        items={[
          ...views.map((value) => ({
            label: viewLabels[value],
            checked: view === value,
            onPress: () => {
              void setView(value);
              setPath([]);
            },
          })),
          ...(view === 'list'
            ? [
                {
                  label: 'Expand all sections',
                  icon: 'forward' as const,
                  onPress: () => {
                    const next: Record<string, boolean> = {};
                    const walk = (list: ContentModule[]) =>
                      list.forEach((module) => {
                        next[module.id] = true;
                        walk(module.modules);
                      });
                    walk(modules);
                    setOpenIds(next);
                  },
                },
                {
                  label: 'Collapse all sections',
                  icon: 'back' as const,
                  onPress: () => {
                    const next: Record<string, boolean> = {};
                    const walk = (list: ContentModule[]) =>
                      list.forEach((module) => {
                        next[module.id] = false;
                        walk(module.modules);
                      });
                    walk(modules);
                    setOpenIds(next);
                  },
                },
              ]
            : []),
        ]}
      />
      <BottomSheet visible={sheetLevel !== null} title="Go to a section" onClose={() => setSheetLevel(null)}>
        {sheetLevel !== null && chain[sheetLevel]
          ? chain[sheetLevel].siblings.map((node, index) => {
              const newCount = allTopics(node).filter((entry) => entry.topic.isUnread).length;
              return (
                <Pressable
                  key={node.id}
                  accessibilityRole="button"
                  onPress={() => choose(sheetLevel, index)}
                  style={[styles.sheetRow, { borderBottomColor: colors.line }]}
                >
                  <Text style={{ flex: 1, color: colors.text, fontSize: textSizes.medium }}>
                    {node.title}
                    {newCount ? ` · ${newCount} new` : ''}
                  </Text>
                  {index === chain[sheetLevel].index ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
                </Pressable>
              );
            })
          : null}
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  box: { borderTopWidth: 1, borderBottomWidth: 1 },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  title: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, fontSize: 20, fontWeight: '800' },
  crumb: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingTop: 10 },
  search: { paddingHorizontal: 16, borderBottomWidth: 1 },
  strip: { flexGrow: 0, borderBottomWidth: 1 },
  stripTab: { paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 3 },
  picker: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderBottomWidth: 1 },
  pickerName: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
});
