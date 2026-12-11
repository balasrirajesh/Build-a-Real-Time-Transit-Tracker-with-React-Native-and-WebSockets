import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import App from '../App';

const MOCK_ROUTES = [
  {
    type: 'Feature',
    properties: {
      route_id: 'A1',
      name: 'Downtown Express A1',
      color: '#2563EB',
      stops: [
        { stop_id: 'A1-S1', name: 'City Hall', coordinate: [-74.006, 40.7128] },
        { stop_id: 'A1-S2', name: 'Canal St', coordinate: [-74.0018, 40.7189] },
      ],
    },
    geometry: {
      type: 'LineString',
      coordinates: [
        [-74.006, 40.7128],
        [-74.0018, 40.7189],
      ],
    },
  },
  {
    type: 'Feature',
    properties: {
      route_id: 'B2',
      name: 'Crosstown Loop B2',
      color: '#DC2626',
      stops: [
        { stop_id: 'B2-S1', name: 'Battery Park', coordinate: [-74.0154, 40.7033] },
        { stop_id: 'B2-S2', name: 'Fulton Center', coordinate: [-74.0079, 40.7104] },
      ],
    },
    geometry: {
      type: 'LineString',
      coordinates: [
        [-74.0154, 40.7033],
        [-74.0079, 40.7104],
      ],
    },
  },
];

const MOCK_VEHICLES = [
  {
    vehicle_id: 'v1',
    route_id: 'A1',
    position: [-74.004, 40.715],
    speed: 45,
    timestamp: '2026-12-11T16:45:00.000Z',
  },
  {
    vehicle_id: 'v3',
    route_id: 'B2',
    position: [-74.011, 40.707],
    speed: 42,
    timestamp: '2026-12-11T16:45:00.000Z',
  },
];

describe('TransitTrackerApp Contract Tests', () => {
  let mockSockets = [];

  beforeEach(() => {
    mockSockets = [];

    global.fetch = jest.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve(MOCK_ROUTES),
      }),
    );

    global.WebSocket = jest.fn(function MockWebSocket(url) {
      this.url = url;
      this.close = jest.fn();
      mockSockets.push(this);
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('renders map container, route polylines, vehicle markers, and bottom sheet on marker press', async () => {
    const { getByTestId, queryByTestId } = render(<App />);

    // Req 5: Main map container exists
    expect(getByTestId('map-container')).toBeTruthy();

    // Req 8: Bottom sheet is NOT visible or present initially
    expect(queryByTestId('vehicle-detail-sheet')).toBeNull();

    // Req 6: At least two route polylines rendered after fetch
    await waitFor(() => {
      expect(getByTestId('polyline-route-A1')).toBeTruthy();
      expect(getByTestId('polyline-route-B2')).toBeTruthy();
    });

    // Simulate WebSocket open + incoming vehicle broadcast
    expect(mockSockets.length).toBeGreaterThanOrEqual(1);
    const activeSocket = mockSockets[0];

    await act(async () => {
      activeSocket.onopen();
      activeSocket.onmessage({ data: JSON.stringify(MOCK_VEHICLES) });
    });

    // Req 7: Vehicle markers rendered from WebSocket data
    const v1Marker = getByTestId('vehicle-marker-v1');
    expect(v1Marker).toBeTruthy();
    expect(getByTestId('vehicle-marker-v3')).toBeTruthy();

    // Req 8 & 9: Tapping marker opens bottom sheet with vehicle details
    fireEvent.press(v1Marker);

    expect(getByTestId('vehicle-detail-sheet')).toBeTruthy();
    expect(getByTestId('detail-vehicle-id').props.children).toBe('v1');
    expect(getByTestId('detail-speed').props.children).toBe('45 km/h');
    expect(getByTestId('detail-last-updated').props.children).toBe(
      '2026-12-11T16:45:00.000Z',
    );
  }, 15000);

  it('exposes window.calculateETA with accurate Haversine math (Req 10)', async () => {
    const { getByTestId } = render(<App />);
    await waitFor(() => expect(getByTestId('polyline-route-A1')).toBeTruthy());

    const fn = globalThis.window?.calculateETA || globalThis.calculateETA;
    expect(typeof fn).toBe('function');

    // ~111.19 km per degree of latitude at constant longitude
    const eta = fn({
      currentPosition: { latitude: 0, longitude: 0 },
      nextStopPosition: { latitude: 1, longitude: 0 },
      speedKmh: 60,
    });

    expect(typeof eta).toBe('number');
    expect(eta).toBeCloseTo(111.195, 1);
    expect(
      fn({
        currentPosition: { latitude: 0, longitude: 0 },
        nextStopPosition: { latitude: 1, longitude: 0 },
        speedKmh: 0,
      }),
    ).toBe(Infinity);
  });

  it('exposes window.getReconnectDelay with exponential backoff capped at 30000ms (Req 11)', async () => {
    const { getByTestId } = render(<App />);
    await waitFor(() => expect(getByTestId('polyline-route-A1')).toBeTruthy());

    const fn = globalThis.window?.getReconnectDelay || globalThis.getReconnectDelay;
    expect(typeof fn).toBe('function');

    expect(fn(0)).toBe(1000);
    expect(fn(1)).toBe(2000);
    expect(fn(2)).toBe(4000);
    expect(fn(10)).toBe(30000);
  });

  it('reconnects WebSocket with exponential backoff when disconnected', async () => {
    jest.useFakeTimers();
    render(<App />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(mockSockets.length).toBe(1);

    await act(async () => {
      mockSockets[0].onclose();
    });

    act(() => {
      jest.advanceTimersByTime(999);
    });
    expect(mockSockets.length).toBe(1);

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(mockSockets.length).toBe(2);

    await act(async () => {
      mockSockets[1].onclose();
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockSockets.length).toBe(3);

    jest.clearAllTimers();
  });
});
