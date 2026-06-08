// metro.config.js — LittleGurd Mobile
// Extends Expo's default Metro config with supabase/polyfill compatibility
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Ensure .cjs files are resolved (supabase-js uses them)
config.resolver.sourceExts = [
  ...config.resolver.sourceExts,
  'cjs',
];

// Ensure supabase realtime and ws work correctly
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
