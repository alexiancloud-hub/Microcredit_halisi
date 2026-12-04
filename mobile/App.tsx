import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { TabBar } from './src/components/TabBar';
import { Route, Router, useNav } from './src/navigation/Router';
import { AppProvider, useApp } from './src/state/AppContext';
import { colors } from './src/theme';
import { Advice } from './src/screens/Advice';
import { Chat } from './src/screens/Chat';
import { CreditRequest } from './src/screens/CreditRequest';
import { CreditResult } from './src/screens/CreditResult';
import { Credits } from './src/screens/Credits';
import { Home } from './src/screens/Home';
import { About, Settings, Support } from './src/screens/Info';
import { Login } from './src/screens/Login';
import { Onboarding } from './src/screens/Onboarding';
import { Profile } from './src/screens/Profile';
import { Register } from './src/screens/Register';
import { Selfie } from './src/screens/Selfie';
import { Training } from './src/screens/Training';
import { Verified } from './src/screens/Verified';
import { Video } from './src/screens/Video';

function Tabs() {
  const { tab, setTab } = useNav();
  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={tab === 'home' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {tab === 'home' && <Home />}
        {tab === 'credits' && <Credits />}
        {tab === 'training' && <Training />}
        {tab === 'profile' && <Profile />}
      </View>
      <TabBar tab={tab} onChange={setTab} />
    </View>
  );
}

function screenFor(route: Route): React.ReactNode {
  switch (route.name) {
    case 'onboarding': return <Onboarding />;
    case 'login': return <Login />;
    case 'register': return <Register />;
    case 'selfie':
      if (route.mode === 'register') return <Selfie mode="register" draft={route.draft} />;
      if (route.mode === 'login') return <Selfie mode="login" phone={route.phone} />;
      return <Selfie mode="verify" />;
    case 'verified': return <Verified />;
    case 'tabs': return <Tabs />;
    case 'creditRequest': return <CreditRequest verificationToken={route.verificationToken} />;
    case 'creditResult': return <CreditResult id={route.id} />;
    case 'video': return <Video id={route.id} />;
    case 'chat': return <Chat />;
    case 'advice': return <Advice />;
    case 'support': return <Support />;
    case 'settings': return <Settings />;
    case 'about': return <About />;
  }
}

const DARK_SCREENS = ['onboarding', 'selfie', 'verified'];

function render(route: Route): React.ReactNode {
  const light = DARK_SCREENS.includes(route.name);
  return (
    <>
      {route.name !== 'tabs' && <StatusBar style={light ? 'light' : 'dark'} />}
      {screenFor(route)}
    </>
  );
}

function Root() {
  const { ready, onboarded, user } = useApp();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.white} />
      </View>
    );
  }
  const initial: Route = user || onboarded ? { name: 'tabs' } : { name: 'onboarding' };
  return <Router initial={initial} render={render} />;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.navy800 }} />;
  }
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}
