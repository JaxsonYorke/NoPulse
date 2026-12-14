import { registerRootComponent } from 'expo';

import App from './App';
// Registers the background session check before any screen exists (phase 3 testing).
import './src/api/sessionCheckTask';
import { initAnalytics } from './src/api/analytics';

// Before anything renders, so an error during start-up is reported too (decision 0033).
initAnalytics();

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
