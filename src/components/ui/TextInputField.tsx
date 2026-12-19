import React, { useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/hooks/useTheme';

interface TextInputFieldProps extends TextInputProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  containerStyle?: StyleProp<ViewStyle>;
  rightAdornment?: React.ReactNode;
}

export function TextInputField({
  label,
  helperText,
  errorText,
  containerStyle,
  rightAdornment,
  multiline,
  style,
  onFocus,
  onBlur,
  ...rest
}: TextInputFieldProps) {
  const { colors, radius, sizes, typography } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Text style={[typography.captionMedium, { color: colors.textSecondary, marginBottom: 6 }]}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: errorText
              ? colors.danger
              : focused
              ? colors.accentInk
              : colors.border,
            borderRadius: radius.md,
            minHeight: multiline ? 112 : sizes.inputHeight,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        <TextInput
          placeholderTextColor={colors.textTertiary}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              minHeight: multiline ? 96 : sizes.inputHeight - 2,
              paddingVertical: multiline ? 12 : 0,
            },
            style,
          ]}
          {...rest}
        />
        {rightAdornment ? <View style={styles.adornment}>{rightAdornment}</View> : null}
      </View>
      {errorText ? (
        <Text style={[typography.caption, { color: colors.danger, marginTop: 4 }]}>
          {errorText}
        </Text>
      ) : helperText ? (
        <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 4 }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  inputBox: {
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 20.5,
  },
  adornment: {
    marginLeft: 8,
    justifyContent: 'center',
  },
});
