import {useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Alert, BackHandler, Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';
import {API_ORIGIN, navigationKind, embeddedNavigationAllowed} from '../lib/links';

const launchUrl = `${API_ORIGIN}/app`;

export default function Website() {
  const web = useRef<WebView<Record<never, never>>>(null);
  const canGoBack = useRef(false);
  const openingExternal = useRef(false);
  const [uri, setUri] = useState(launchUrl);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const source = useMemo(() => ({uri}), [uri]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack.current || failed) return false;
      web.current?.goBack();
      return true;
    });
    return () => subscription.remove();
  }, [failed]);

  function restart() {
    // Always GET the session-aware launch page, never replay a form submission.
    canGoBack.current = false;
    setUri(launchUrl);
    setFailed(false);
    setAttempt(value => value + 1);
  }

  async function openExternal(url: string) {
    const kind = navigationKind(url);
    if (openingExternal.current || !['external', 'telephone', 'email'].includes(kind)) return;
    openingExternal.current = true;
    try {
      if (kind === 'telephone' || kind === 'email') await Linking.openURL(url);
      else await WebBrowser.openBrowserAsync(url);
    } catch {Alert.alert('Unable to open this link', 'Please try again.');}
    finally {openingExternal.current = false;}
  }

  return <SafeAreaView style={styles.container} edges={['top', 'right', 'bottom', 'left']}>
    <WebView<Record<never, never>> ref={web} key={attempt} source={source} style={styles.container}
      // Persistent, app-private first-party cookies use the existing website login.
      incognito={false} sharedCookiesEnabled={false} thirdPartyCookiesEnabled={false}
      originWhitelist={['*']} mixedContentMode="never" allowFileAccess={false}
      allowUniversalAccessFromFileURLs={false} javaScriptCanOpenWindowsAutomatically={false}
      webviewDebuggingEnabled={false} geolocationEnabled
      applicationNameForUserAgent="MoveAMotor/0.1.0"
      contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}
      allowsBackForwardNavigationGestures bounces={false}
      startInLoadingState renderLoading={() => <View style={styles.overlay}><ActivityIndicator color="#082247" accessibilityLabel="Loading MoveAMotor"/></View>}
      renderError={() => <View/>}
      onShouldStartLoadWithRequest={request => {
        if (request.isTopFrame === false) return embeddedNavigationAllowed(request.url);
        const kind = navigationKind(request.url);
        if (kind === 'internal') return true;
        if (kind !== 'blocked') void openExternal(request.url);
        return false;
      }}
      onOpenWindow={({nativeEvent: {targetUrl}}) => {
        const kind = navigationKind(targetUrl);
        if (kind === 'internal') setUri(targetUrl);
        else if (kind !== 'blocked') void openExternal(targetUrl);
      }}
      onNavigationStateChange={state => {canGoBack.current = state.canGoBack;}}
      onError={() => setFailed(true)}
      onContentProcessDidTerminate={() => setFailed(true)}
      onRenderProcessGone={() => setFailed(true)}
    />
    {failed && <View style={styles.overlay} accessibilityRole="alert">
      <Text style={styles.title}>Unable to load MoveAMotor</Text>
      <Text style={styles.message}>Check your connection and try again.</Text>
      <Pressable style={styles.button} accessibilityRole="button" onPress={restart}><Text style={styles.buttonText}>Try again</Text></Pressable>
    </View>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#ffffff'},
  overlay: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16},
  title: {fontSize: 20, fontWeight: '600', color: '#082247', textAlign: 'center'},
  message: {fontSize: 16, color: '#526174', textAlign: 'center'},
  button: {backgroundColor: '#082247', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12},
  buttonText: {color: '#ffffff', fontSize: 16, fontWeight: '600'},
});
