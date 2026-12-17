import { StyleSheet, View } from 'react-native';

import { TileKind } from '../../utils/topicKind';
import Text from './Text';

const tiles: Record<TileKind, { text: string; colour: string }> = {
  pdf: { text: 'PDF', colour: '#b03a2e' },
  sld: { text: 'SLD', colour: '#b9560b' },
  doc: { text: 'DOC', colour: '#2563a8' },
  xls: { text: 'XLS', colour: '#1e7a46' },
  img: { text: 'IMG', colour: '#7d3c98' },
  vid: { text: 'VID', colour: '#137a73' },
  web: { text: 'WEB', colour: '#566573' },
  list: { text: 'LIST', colour: '#707b7c' },
  task: { text: 'TASK', colour: '#5b4fc4' },
  quiz: { text: 'QUIZ', colour: '#9a6a08' },
  chat: { text: 'CHAT', colour: '#2471a3' },
};

// The small coloured square that stands for a kind of file or topic (design: .ftile).
export default function FileTile({ kind }: { kind: TileKind }) {
  const tile = tiles[kind];
  return (
    <View style={[styles.tile, { backgroundColor: tile.colour }]}>
      <Text style={styles.text}>{tile.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  text: { color: '#ffffff', fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
});
