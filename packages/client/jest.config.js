module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-maps|@gorhom/bottom-sheet|react-native-reanimated|react-native-gesture-handler|react-native-safe-area-context)/)',
  ],
};
