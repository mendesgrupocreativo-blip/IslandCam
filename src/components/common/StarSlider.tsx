import Slider, { SliderProps } from '@react-native-community/slider';
import { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

type StarSliderProps = SliderProps & {
  starColor: string;
  starSize?: number;
  containerStyle?: StyleProp<ViewStyle>;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export default function StarSlider({
  starColor,
  starSize = 13,
  containerStyle,
  value = 0,
  minimumValue = 0,
  maximumValue = 100,
  style,
  ...rest
}: StarSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);

  const safeMin = Number(minimumValue);
  const safeMax = Number(maximumValue);
  const safeValue = Number(value);
  const range = safeMax - safeMin || 1;
  const progress = clamp((safeValue - safeMin) / range, 0, 1);

  const starLeft = useMemo(() => {
    if (!trackWidth) {
      return 0;
    }
    const travel = Math.max(0, trackWidth - starSize);
    return progress * travel;
  }, [progress, starSize, trackWidth]);

  const handleLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  return (
    <View style={[styles.container, containerStyle]} onLayout={handleLayout}>
      <Slider
        {...rest}
        value={safeValue}
        minimumValue={safeMin}
        maximumValue={safeMax}
        thumbTintColor="transparent"
        style={[styles.slider, style]}
      />
      <Text
        pointerEvents="none"
        style={[
          styles.star,
          {
            color: starColor,
            fontSize: starSize,
            left: starLeft,
            marginTop: -(starSize * 0.56)
          }
        ]}
      >
        ✦
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'center'
  },
  slider: {
    width: '100%'
  },
  star: {
    position: 'absolute',
    top: '50%',
    textAlign: 'center',
    includeFontPadding: false
  }
});

