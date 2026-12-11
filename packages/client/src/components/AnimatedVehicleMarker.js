import React, { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { ANIMATION_DURATION_MS } from '../config';

const AnimatedVehicleMarker = memo(function AnimatedVehicleMarker({
  vehicle,
  color = '#2563EB',
  isSelected = false,
  onPress,
}) {
  const [longitude, latitude] = vehicle.position;
  const latAnim = useRef(new Animated.Value(latitude)).current;
  const lonAnim = useRef(new Animated.Value(longitude)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      latAnim.setValue(latitude);
      lonAnim.setValue(longitude);
      return;
    }

    Animated.parallel([
      Animated.timing(latAnim, {
        toValue: latitude,
        duration: ANIMATION_DURATION_MS,
        useNativeDriver: false,
      }),
      Animated.timing(lonAnim, {
        toValue: longitude,
        duration: ANIMATION_DURATION_MS,
        useNativeDriver: false,
      }),
    ]).start();
  }, [latitude, longitude, latAnim, lonAnim]);

  const MarkerComponent = Marker.Animated || Marker;
  const markerTestId = `vehicle-marker-${vehicle.vehicle_id}`;

  return (
    <MarkerComponent
      testID={markerTestId}
      data-testid={markerTestId}
      coordinate={{ latitude: latAnim, longitude: lonAnim }}
      anchor={{ x: 0.5, y: 0.5 }}
      onPress={() => onPress(vehicle)}
    >
      <View
        style={[
          styles.badge,
          { backgroundColor: color },
          isSelected && styles.badgeSelected,
        ]}
      >
        <Text style={styles.badgeText}>{vehicle.vehicle_id.toUpperCase()}</Text>
      </View>
    </MarkerComponent>
  );
});

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  badgeSelected: {
    borderColor: '#FACC15',
    transform: [{ scale: 1.15 }],
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});

export default AnimatedVehicleMarker;
