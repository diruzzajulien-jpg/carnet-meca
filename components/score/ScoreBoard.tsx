import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { colors } from '@/constants/theme';
import type { RigourScore, ScoreView } from '@/types/carnet';

export function ScoreBoard({ score }: { score: RigourScore }) {
  return (
    <View style={styles.wrap}>
      <ScoreCard title="Score global" view={score.global} />
      <ScoreCard title="Propriétaire actuel" view={score.currentOwner} />
    </View>
  );
}

function ScoreCard({ title, view }: { title: string; view: ScoreView }) {
  return (
    <Card>
      <Text style={styles.kicker}>{title}</Text>
      <View style={styles.row}>
        <Text style={styles.score}>{view.score == null ? 'N/A' : view.score.toFixed(1)}</Text>
        <Text style={styles.grade}>{view.grade}</Text>
      </View>
      {view.pillars.map((pillar) => (
        <View key={pillar.key} style={styles.pillar}>
          <Text style={styles.pillarLabel}>
            {pillar.label} · {pillar.points == null ? 'exclu' : `${pillar.points} / ${pillar.weight}`}
          </Text>
          <Text style={styles.detail}>{pillar.detail}</Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  kicker: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  score: { color: colors.ink, fontSize: 36, fontWeight: '800' },
  grade: { color: colors.ink, fontSize: 22, fontWeight: '700', marginBottom: 6 },
  pillar: { marginTop: 6, gap: 2 },
  pillarLabel: { color: colors.ink, fontWeight: '600' },
  detail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
});
