import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

interface MarkdownTextProps {
  content: string;
  color?: string;
}

function renderInline(
  line: string,
  baseColor: string,
  boldColor: string,
  linkColor: string
) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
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
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <Text
          key={idx}
          onPress={() => void Linking.openURL(linkMatch[2])}
          style={{ color: linkColor, textDecorationLine: 'underline', fontWeight: '500' }}
        >
          {linkMatch[1]}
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
  const { colors, typography, radius } = useTheme();
  const baseColor = color ?? colors.textPrimary;
  const blocks = content.split(/\n/);

  return (
    <View style={styles.container}>
      {blocks.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <View key={index} style={styles.spacer} />;
        }

        if (line.startsWith('> ')) {
          return (
            <View
              key={index}
              style={[
                styles.lawBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Text style={[typography.bodySm, { color: baseColor, lineHeight: 20 }]}>
                {renderInline(line.slice(2), baseColor, colors.textPrimary, colors.accentInk)}
              </Text>
            </View>
          );
        }

        if (line.startsWith('### ')) {
          return (
            <Text
              key={index}
              style={[typography.captionMedium, { color: colors.accentInk, marginTop: 8, letterSpacing: 0.1 }]}
            >
              {line.slice(4)}
            </Text>
          );
        }

        if (line.startsWith('## ')) {
          return (
            <Text key={index} style={[typography.h3, { color: colors.textPrimary, marginTop: 8 }]}>
              {line.slice(3)}
            </Text>
          );
        }

        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <View key={index} style={styles.bulletRow}>
              <Text style={[styles.bulletGlyph, { color: colors.accentInk }]}>•</Text>
              <Text style={[typography.bodySm, styles.bulletText, { color: baseColor, lineHeight: 21 }]}>
                {renderInline(line.slice(2), baseColor, colors.textPrimary, colors.accentInk)}
              </Text>
            </View>
          );
        }

        return (
          <Text key={index} style={[typography.bodySm, { color: baseColor, lineHeight: 21 }]}>
            {renderInline(line, baseColor, colors.textPrimary, colors.accentInk)}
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
  lawBox: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginVertical: 3,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 2,
    marginTop: 2,
  },
  bulletGlyph: {
    fontSize: 15,
    lineHeight: 21,
    marginRight: 8,
    fontWeight: '700',
  },
  bulletText: {
    flex: 1,
  },
});
