import { ActivityIndicator, Button, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import CourseCard from '../components/CourseCard';
import { useCourses } from '../hooks/useCourses';

export default function CoursesScreen() {
  const query = useCourses();

  // Loading the first time: nothing saved yet to show.
  if (query.isPending) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // The first load failed and there is no saved copy.
  if (query.isError && query.data === undefined) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Could not load your courses</Text>
        <Text style={styles.message}>Brightspace did not answer. Nothing was changed.</Text>
        <Button title="Try again" onPress={() => query.refetch()} />
      </View>
    );
  }

  const courses = query.data?.data ?? [];

  return (
    <FlatList
      data={courses}
      keyExtractor={(course) => String(course.id)}
      renderItem={({ item }) => <CourseCard course={item} />}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => {
            query.refetch();
          }}
        />
      }
      ListHeaderComponent={
        query.isRefetchError ? <Text style={styles.failed}>Couldn't refresh · showing saved data</Text> : undefined
      }
      ListEmptyComponent={
        <View style={styles.centered}>
          <Text style={styles.title}>No courses yet</Text>
          <Text style={styles.message}>Courses you are enrolled in this term will show up here.</Text>
        </View>
      }
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingVertical: 8, flexGrow: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  title: { fontSize: 18, fontWeight: '700' },
  message: { fontSize: 14, textAlign: 'center', marginBottom: 8 },
  failed: { textAlign: 'center', color: '#c0392b', fontWeight: '600', paddingVertical: 6 },
});
