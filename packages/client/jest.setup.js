/* global jest */

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  return {
    GestureHandlerRootView: ({ children, ...props }) => <View {...props}>{children}</View>,
  };
});

jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {};
  return Reanimated;
});

jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View, Pressable } = require('react-native');

  const MapView = ({ children, ...props }) => <View {...props}>{children}</View>;
  const Polyline = (props) => <View {...props} />;
  const UrlTile = (props) => <View {...props} />;
  const Marker = ({ children, onPress, ...props }) => (
    <Pressable onPress={onPress} {...props}>
      {children}
    </Pressable>
  );
  Marker.Animated = Marker;

  return {
    __esModule: true,
    default: MapView,
    Polyline,
    UrlTile,
    Marker,
  };
});

jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react');
  const { View } = require('react-native');

  const BottomSheet = ({ children, ...props }) => <View {...props}>{children}</View>;
  const BottomSheetView = ({ children, ...props }) => <View {...props}>{children}</View>;

  return {
    __esModule: true,
    default: BottomSheet,
    BottomSheetView,
  };
});
