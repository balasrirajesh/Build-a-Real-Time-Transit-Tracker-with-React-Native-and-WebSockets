import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { calculateETA, findNextStop } from '../utils/geo';

export default function VehicleDetailSheet({ vehicle, routes, onClose }) {
  const snapPoints = useMemo(() => ['34%'], []);

  if (!vehicle) {
    return null;
  }

  const nextStop = findNextStop(vehicle, routes);
  const etaMinutes = nextStop
    ? calculateETA({
        currentPosition: {
          latitude: vehicle.position[1],
          longitude: vehicle.position[0],
        },
        nextStopPosition: nextStop.coordinate,
        speedKmh: vehicle.speed,
      })
    : null;

  const formattedEta =
    etaMinutes === null
      ? 'N/A'
      : !Number.isFinite(etaMinutes)
        ? 'Stopped'
        : `${etaMinutes.toFixed(1)} min`;

  return (
    <BottomSheet
      index={0}
      snapPoints={snapPoints}
      enablePanDownToClose
      onClose={onClose}
      backgroundStyle={styles.sheetBackground}
    >
      <BottomSheetView
        testID="vehicle-detail-sheet"
        data-testid="vehicle-detail-sheet"
        style={styles.container}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.routePill}>Route {vehicle.route_id}</Text>
            <Text
              testID="detail-vehicle-id"
              data-testid="detail-vehicle-id"
              style={styles.vehicleTitle}
            >
              {vehicle.vehicle_id}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Close</Text>
          </Pressable>
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Speed</Text>
            <Text
              testID="detail-speed"
              data-testid="detail-speed"
              style={styles.metricValue}
            >
              {`${vehicle.speed} km/h`}
            </Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>
              {nextStop ? `ETA to ${nextStop.name}` : 'Estimated Arrival'}
            </Text>
            <Text style={styles.metricValue}>{formattedEta}</Text>
          </View>
        </View>

        <View style={styles.timestampRow}>
          <Text style={styles.metricLabel}>Last Updated</Text>
          <Text
            testID="detail-last-updated"
            data-testid="detail-last-updated"
            style={styles.timestampValue}
          >
            {vehicle.timestamp}
          </Text>
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  routePill: {
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    fontWeight: '700',
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  vehicleTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  timestampRow: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
  },
  timestampValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#334155',
  },
});
