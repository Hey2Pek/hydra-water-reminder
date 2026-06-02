import React from 'react';
import { View, Text, StyleSheet, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

interface GlassCardProps extends ViewProps {
  title?: string;
  children: React.ReactNode;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, title, style, ...rest }) => {
  return (
    <View style={[styles.container, style]} {...rest}>
      <BlurView intensity={25} tint="dark" style={styles.blur}>
        <View style={styles.content}>
          {title && <Text style={styles.title}>{title}</Text>}
          {children}
        </View>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glassBackground, // fallback for android if blur fails
  },
  blur: {
    flex: 1,
  },
  content: {
    padding: 24,
  },
  title: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    marginBottom: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    fontWeight: typography.weights.medium as any,
  }
});
