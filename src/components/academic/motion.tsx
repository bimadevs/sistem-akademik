import { useEffect, useRef, type PropsWithChildren } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useIsDark, usePalette } from './theme';

const pressSpring = {
  damping: 18,
  stiffness: 340,
  mass: 0.65,
  reduceMotion: ReduceMotion.System,
};

export const listItemLayout = LinearTransition.springify()
  .damping(22)
  .stiffness(240)
  .reduceMotion(ReduceMotion.System);

export const listItemEntering = FadeInDown.duration(220)
  .springify()
  .damping(22)
  .stiffness(240)
  .reduceMotion(ReduceMotion.System);

export const listItemExiting = FadeOutUp.duration(180)
  .easing(Easing.in(Easing.cubic))
  .reduceMotion(ReduceMotion.System);

export type HighlightTone = 'primary' | 'light' | 'none';

type ApplePressableProps = Omit<PressableProps, 'style' | 'children'> & {
  children: PressableProps['children'];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  highlightTone?: HighlightTone;
  highlightRadius?: number;
};

/** Tactile Apple fluid spring pressable with luminous press sheen honoring Reduce Motion. */
export function ApplePressable({
  children,
  style,
  contentStyle,
  scaleTo = 0.95,
  highlightTone = 'primary',
  highlightRadius,
  disabled,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...rest
}: ApplePressableProps) {
  const dark = useIsDark();
  const scale = useSharedValue(1);
  const highlight = useSharedValue(0);
  const hovered = useRef(false);

  const flatStyle = StyleSheet.flatten(contentStyle);
  const resolvedRadius = highlightRadius ?? (typeof flatStyle?.borderRadius === 'number' ? flatStyle.borderRadius : 0);
  const sheenRgb =
    highlightTone === 'light'
      ? 'rgba(255,255,255,0.20)'
      : dark
        ? 'rgba(41,151,255,0.14)'
        : 'rgba(0,102,204,0.08)';

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: highlight.value,
  }));

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        if (!disabled) {
          scale.set(withSpring(scaleTo, pressSpring));
          if (highlightTone !== 'none') {
            highlight.set(withTiming(1, { duration: 90, reduceMotion: ReduceMotion.System }));
          }
        }
        onPressIn?.(event);
      }}
      onHoverIn={(event) => {
        if (Platform.OS === 'web' && !disabled) {
          hovered.current = true;
          if (highlightTone !== 'none') {
            highlight.set(withTiming(0.55, { duration: 120, reduceMotion: ReduceMotion.System }));
          }
        }
        onHoverIn?.(event);
      }}
      onHoverOut={(event) => {
        hovered.current = false;
        if (Platform.OS === 'web' && highlightTone !== 'none') {
          highlight.set(withTiming(0, { duration: 180, reduceMotion: ReduceMotion.System }));
        }
        onHoverOut?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, pressSpring));
        if (highlightTone !== 'none') {
          highlight.set(withTiming(hovered.current ? 0.55 : 0, { duration: 220, reduceMotion: ReduceMotion.System }));
        }
        onPressOut?.(event);
      }}
      style={[
        Platform.OS === 'web'
          ? ({ cursor: disabled ? 'default' : 'pointer' } as unknown as ViewStyle)
          : undefined,
        style,
      ]}
    >
      {(state) => (
        <Animated.View style={[contentStyle, animatedStyle]}>
          {typeof children === 'function' ? children(state) : children}
          {highlightTone !== 'none' && (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: resolvedRadius,
                  borderTopLeftRadius: flatStyle?.borderTopLeftRadius ?? resolvedRadius,
                  borderTopRightRadius: flatStyle?.borderTopRightRadius ?? resolvedRadius,
                  borderBottomLeftRadius: flatStyle?.borderBottomLeftRadius ?? resolvedRadius,
                  borderBottomRightRadius: flatStyle?.borderBottomRightRadius ?? resolvedRadius,
                  backgroundColor: sheenRgb,
                },
                overlayStyle,
              ]}
            />
          )}
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Crisp Apple fluid fade-and-rise entrance honoring system Reduce Motion. */
export function Reveal({
  children,
  delay = 0,
  style,
}: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle> }>) {
  const capped = Math.max(0, Math.min(delay, 160));
  const entering = FadeInDown.duration(260)
    .delay(capped)
    .springify()
    .damping(22)
    .stiffness(240)
    .reduceMotion(ReduceMotion.System);

  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}

/** Subtle neutral pulsing skeleton block that settles immediately under Reduce Motion. */
export function SkeletonBlock({
  width,
  height,
  radius = 10,
  inverse = false,
  style,
}: {
  width?: ViewStyle['width'];
  height: number;
  radius?: number;
  inverse?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 750, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.System }),
          withTiming(0.45, { duration: 750, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.System }),
        ),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(opacity);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessible={false}
      style={[
        {
          width: width ?? '100%',
          height,
          borderRadius: radius,
          backgroundColor: inverse ? 'rgba(255,255,255,0.14)' : palette.surfaceMuted,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}
