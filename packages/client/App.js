import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import MapView, { Polyline, UrlTile } from 'react-native-maps';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { API_BASE_URL, WS_URL } from './src/config';
import { registerGeoGlobals } from './src/utils/geo';
import { registerWebSocketGlobals, useWebSocket } from './src/hooks/useWebSocket';
import AnimatedVehicleMarker from './src/components/AnimatedVehicleMarker';
import VehicleDetailSheet from './src/components/VehicleDetailSheet';

registerGeoGlobals();
registerWebSocketGlobals();

const INITIAL_REGION = {
  latitude: 40.718,
  longitude: -74.002,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
};

const ROUTE_COLORS = ['#2563EB', '#DC2626', '#059669', '#7C3AED'];

export default function App() {
  const [routes, setRoutes] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const { vehicles, connectionStatus, reconnectAttempt } = useWebSocket(WS_URL);

  useEffect(() => {
    registerGeoGlobals();
    registerWebSocketGlobals();

    let cancelled = false;
    fetch(`${API_BASE_URL}/routes`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setRoutes(data);
        }
      })
      .catch((err) => {
        console.warn('Failed to fetch routes:', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const routeColorMap = useMemo(() => {
    const map = new Map();
    routes.forEach((route, index) => {
      const routeId = route.properties?.route_id;
      const color = route.properties?.color || ROUTE_COLORS[index % ROUTE_COLORS.length];
      if (routeId) {
        map.set(routeId, color);
      }
    });
    return map;
  }, [routes]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.vehicle_id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId],
  );

  const statusLabel =
    connectionStatus === 'connected'
      ? `Live (${vehicles.length} vehicles)`
      : connectionStatus === 'reconnecting'
        ? `Reconnecting (attempt ${reconnectAttempt})...`
        : 'Connecting...';

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaView style={styles.root}>
        <View style={styles.statusBar}>
          <View
            style={[
              styles.statusDot,
              connectionStatus === 'connected' ? styles.dotLive : styles.dotWarn,
            ]}
          />
          <Text style={styles.statusText}>{statusLabel}</Text>
        </View>

        <MapView
          testID="map-container"
          data-testid="map-container"
          style={styles.map}
          initialRegion={INITIAL_REGION}
        >
          <UrlTile
            urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maximumZ={19}
            flipY={false}
          />

          {routes.map((route, index) => {
            const routeId = route.properties?.route_id || `route-${index}`;
            const polylineTestId = `polyline-route-${routeId}`;
            const coordinates = (route.geometry?.coordinates || []).map(
              ([longitude, latitude]) => ({ latitude, longitude }),
            );

            return (
              <Polyline
                key={routeId}
                testID={polylineTestId}
                data-testid={polylineTestId}
                coordinates={coordinates}
                strokeColor={routeColorMap.get(routeId) || ROUTE_COLORS[0]}
                strokeWidth={4}
              />
            );
          })}

          {vehicles.map((vehicle) => (
            <AnimatedVehicleMarker
              key={vehicle.vehicle_id}
              vehicle={vehicle}
              color={routeColorMap.get(vehicle.route_id) || ROUTE_COLORS[0]}
              isSelected={vehicle.vehicle_id === selectedVehicleId}
              onPress={(v) => setSelectedVehicleId(v.vehicle_id)}
            />
          ))}
        </MapView>

        <VehicleDetailSheet
          vehicle={selectedVehicle}
          routes={routes}
          onClose={() => setSelectedVehicleId(null)}
        />
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotLive: {
    backgroundColor: '#22C55E',
  },
  dotWarn: {
    backgroundColor: '#F59E0B',
  },
  statusText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  map: {
    flex: 1,
  },
});
