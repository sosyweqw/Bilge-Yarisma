import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

interface MarkdownTextProps {
  content: string;
  color?: string;
}

function renderInlineBold(line: string, baseColor: string, boldColor: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Text key={idx} style={{ fontWeight: '600', color: boldColor }}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <Text key={idx} style={{ fontWeight: '600', color: boldColor }}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return (
      <Text key={idx} style={{ color: baseColor }}>
        {part}
      </Text>
    );
  });
}

export function MarkdownText({ content, color }: MarkdownTextProps) {
  const { colors, typography } = useTheme();
  const baseColor = color ?? colors.textPrimary;
  const blocks = content.split(/\n/);

  return (
    <View style={styles.container}>
      {blocks.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <View key={index} style={styles.spacer} />;
        }

        if (line.startsWith('### ')) {
          return (
            <Text key={index} style={[typography.h3, { color: colors.textPrimary, marginTop: 6 }]}>
              {line.slice(4)}
            </Text>
          );
        }

        if (line.startsWith('## ')) {
          return (
            <Text key={index} style={[typography.h2, { color: colors.textPrimary, marginTop: 6 }]}>
              {line.slice(3)}
            </Text>
          );
        }

        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <View key={index} style={styles.bulletRow}>
              <Text style={[styles.bulletGlyph, { color: colors.accentInk }]}>•</Text>
              <Text style={[typography.body, styles.bulletText, { color: baseColor }]}>
                {renderInlineBold(line.slice(2), baseColor, colors.textPrimary)}
              </Text>
            </View>
          );
        }

        return (
          <Text key={index} style={[typography.body, { color: baseColor }]}>
            {renderInlineBold(line, baseColor, colors.textPrimary)}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  spacer: {
    height: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 2,
    marginTop: 2,
  },
  bulletGlyph: {
    fontSize: 15,
    lineHeight: 22,
    marginRight: 8,
    fontWeight: '700',
  },
  bulletText: {
    flex: 1,
  },
});
