import {useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Alert, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import {createAndroidBack, trackEdits, type BackPrompt} from '../lib/androidBack';
import {useConversationPush} from '../lib/useConversationPush';
import {productionOrigin} from '../lib/conversationPush';
import BackConfirmation from './BackConfirmation';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import {API_ORIGIN, DEMO_ORIGIN, canEnterDemo, navigationKind, embeddedNavigationAllowed, type WebsiteMode} from '../lib/links';

export default function Website() {
  const [mode, setMode] = useState<WebsiteMode>('marketplace');
  // Remount the complete session so URLs, history and pending callbacks never cross modes.
  return <WebsiteSession key={mode} mode={mode} onChangeMode={setMode}/>;
}

function WebsiteSession({mode, onChangeMode}: {mode: WebsiteMode; onChangeMode: (mode: WebsiteMode) => void}) {
  const isDemo = mode === 'demo';
  // The mobile home route opens the right workspace when a session exists.
  const launchUrl = isDemo ? `${DEMO_ORIGIN}/login` : `${API_ORIGIN}/`;
  const web = useRef<WebView<Record<never, never>>>(null);
  const canGoBack = useRef(false);
  const openingExternal = useRef(false);
  const [uri, setUri] = useState(launchUrl);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [showDemoEntry, setShowDemoEntry] = useState(false);
  const source = useMemo(() => ({uri}), [uri]);

  const [prompt, setPrompt] = useState<BackPrompt | null>(null);
  const origin = isDemo ? DEMO_ORIGIN : API_ORIGIN;
  const android = Platform.OS === 'android';
  const pushEnabled = !isDemo && origin === productionOrigin;
  const push = useConversationPush(pushEnabled, script => web.current?.injectJavaScript(script));
  const back = useRef<ReturnType<typeof createAndroidBack> | null>(null);
  useEffect(() => {
    if (!android) return;
    const controller = createAndroidBack({
      origin,
      inject: script => web.current?.injectJavaScript(script),
      goBack: () => web.current?.goBack(),
      show: setPrompt,
      exit: () => BackHandler.exitApp(),
    });
    back.current = controller;
    return () => {
      back.current = null;
      controller.dispose();
    };
  }, [android, origin]);

  useEffect(() => {
    if (!android) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress',
      () => back.current?.press(!!web.current && !failed) ?? true);
    return () => subscription.remove();
  }, [android, failed]);

  function restart() {
    // Always GET the session-aware launch page, never replay a form submission.
    canGoBack.current = false;
    setShowDemoEntry(false);
    setUri(launchUrl);
    setFailed(false);
    setAttempt(value => value + 1);
  }

  async function openExternal(url: string) {
    const kind = navigationKind(url, mode);
    if (openingExternal.current || !['external', 'telephone', 'email'].includes(kind)) return;
    openingExternal.current = true;
    try {
      if (kind === 'telephone' || kind === 'email') await Linking.openURL(url);
      else await WebBrowser.openBrowserAsync(url);
    } catch {Alert.alert('Unable to open this link', 'Please try again.');}
    finally {openingExternal.current = false;}
  }

  return <SafeAreaView style={styles.container} edges={['top', 'right', 'bottom', 'left']}>
    <View style={styles.container}>
      <WebView<Record<never, never>> ref={web} key={attempt} source={source} style={styles.container}
        // On iOS the demo gets a fresh nonpersistent WKWebsiteDataStore on every entry.
        incognito={isDemo} cacheEnabled={!isDemo} sharedCookiesEnabled={false} thirdPartyCookiesEnabled={false}
        originWhitelist={['*']} mixedContentMode="never" allowFileAccess={false}
        allowUniversalAccessFromFileURLs={false} javaScriptCanOpenWindowsAutomatically={false}
        webviewDebuggingEnabled={false} geolocationEnabled
        applicationNameForUserAgent={`MoveAMotor/${Constants.expoConfig?.version ?? '1.0'}${pushEnabled ? ' MoveAMotorPush/1' : ''}`}
        allowsInlineMediaPlayback mediaCapturePermissionGrantType="prompt"
        contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}
        allowsBackForwardNavigationGestures bounces={false}
        startInLoadingState renderLoading={() => <View style={styles.overlay}><ActivityIndicator color="#082247" accessibilityLabel="Loading MoveAMotor"/></View>}
        renderError={() => <View/>}
        injectedJavaScript={android ? trackEdits(origin) : undefined}
        onMessage={e => {
          const {data, url} = e.nativeEvent;
          if (android && data.startsWith('mam-back:')) back.current?.receive(data, url, canGoBack.current);
          else push.receive(data, url);
        }}
        onLoadStart={() => { back.current?.reset(); push.reset(); }}
        onLoadEnd={() => push.hello()}
        onShouldStartLoadWithRequest={request => {
          if (request.isTopFrame === false) return embeddedNavigationAllowed(request.url, mode);
          const kind = navigationKind(request.url, mode);
          if (kind === 'internal') return true;
          if (kind !== 'blocked') void openExternal(request.url);
          return false;
        }}
        onOpenWindow={({nativeEvent: {targetUrl}}) => {
          const kind = navigationKind(targetUrl, mode);
          if (kind === 'internal') setUri(targetUrl);
          else if (kind !== 'blocked') void openExternal(targetUrl);
        }}
        onNavigationStateChange={state => {
          canGoBack.current = state.canGoBack;
          setShowDemoEntry(!isDemo && !state.loading && canEnterDemo(state.url, Platform.OS));
        }}
        onError={() => setFailed(true)}
        onContentProcessDidTerminate={() => setFailed(true)}
        onRenderProcessGone={() => setFailed(true)}
      />
      {failed && <View style={styles.overlay} accessibilityRole="alert">
        <Text style={styles.title}>Unable to load MoveAMotor</Text>
        <Text style={styles.message}>Check your connection and try again.</Text>
        <Pressable style={styles.button} accessibilityRole="button" onPress={restart}><Text style={styles.buttonText}>Try again</Text></Pressable>
      </View>}
    </View>
    {android && prompt && <BackConfirmation prompt={prompt} decide={(id, confirm) => back.current?.decide(id, confirm)}/>}
    {(isDemo || (showDemoEntry && !failed)) && <Pressable
      accessibilityRole="button" style={styles.demoAction}
      onPress={() => onChangeMode(isDemo ? 'marketplace' : 'demo')}>
      <Text style={styles.demoActionText}>{isDemo ? 'Exit demo' : 'Demo sign-in'}</Text>
    </Pressable>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#ffffff'},
  demoAction: {minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16},
  demoActionText: {fontSize: 14, fontWeight: '600', color: '#082247'},
  overlay: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16},
  title: {fontSize: 20, fontWeight: '600', color: '#082247', textAlign: 'center'},
  message: {fontSize: 16, color: '#526174', textAlign: 'center'},
  button: {backgroundColor: '#082247', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12},
  buttonText: {color: '#ffffff', fontSize: 16, fontWeight: '600'},
});
