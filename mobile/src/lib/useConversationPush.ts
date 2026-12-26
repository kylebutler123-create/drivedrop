import {useEffect, useRef} from 'react';
import {AppState, Platform} from 'react-native';
import * as Notifications from 'expo-notifications';
import {AndroidImportance, IosAuthorizationStatus} from 'expo-notifications';
import Constants from 'expo-constants';
import {conversationId, inMarketplace, linkDevice, openThread, trustedPage} from './conversationPush';

type Inject = (script: string) => void;
let visibleThread = '';
let lastTap = '';

Notifications.setNotificationHandler({
  handleNotification: async notification => {
    const id = conversationId(notification.request.content.data);
    const show = !!id && !(AppState.currentState === 'active' && visibleThread === id);
    return {shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false};
  },
});

async function tokenForDevice() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages, quotes and offers', importance: AndroidImportance.HIGH,
      sound: 'default', vibrationPattern: [0, 200, 150, 200],
    });
  }
  let status = await Notifications.getPermissionsAsync();
  if (status.status === 'undetermined' && status.canAskAgain) {
    status = await Notifications.requestPermissionsAsync({ios: {allowAlert: true, allowSound: true, allowBadge: false}});
  }
  if (!status.granted && status.ios?.status !== IosAuthorizationStatus.PROVISIONAL) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error('Missing app project');
  return (await Notifications.getExpoPushTokenAsync({projectId})).data;
}

// A cold-start response can arrive before WebView is mounted or signed in.
// Wait for the page to acknowledge the target before clearing it on the OS.
export function useConversationPush(enabled: boolean, inject: Inject) {
  const view = useRef(inject);
  const state = useRef({ready: false, binding: '', pending: '', generation: 0, retries: 0});
  const retry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { view.current = inject; }, [inject]);

  function deliver() {
    const s = state.current;
    if (s.ready && s.pending) view.current(openThread(s.pending));
  }
  function scheduleRetry() {
    const s = state.current;
    clearTimeout(retry.current);
    if (s.binding && s.retries < 3) {
      retry.current = setTimeout(register, 4000 * 2 ** s.retries++);
    }
  }
  function register() {
    const s = state.current;
    if (!s.binding || !s.ready) return;
    const generation = ++s.generation;
    clearTimeout(retry.current);
    tokenForDevice().then(token => {
      if (s.ready && s.generation === generation) {
        view.current(linkDevice(s.binding, Platform.OS, token));
      }
    }).catch(() => { if (s.generation === generation) scheduleRetry(); });
  }
  function reset() {
    const s = state.current;
    s.ready = false; s.binding = ''; s.generation++; s.retries = 0;
    visibleThread = '';
    clearTimeout(retry.current);
  }
  const refreshRegistration = useRef(register);
  useEffect(() => { refreshRegistration.current = register; });
  useEffect(() => {
    if (!enabled) return;
    const s = state.current;
    function tapped(response: Notifications.NotificationResponse | null) {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const request = response.notification.request;
      const id = conversationId(request.content.data);
      const tap = request.identifier + ':' + response.notification.date;
      if (!id || tap === lastTap) return;
      lastTap = tap;
      s.pending = id;
      deliver();
    }
    const listener = Notifications.addNotificationResponseReceivedListener(tapped);
    const device = Notifications.addPushTokenListener(() => refreshRegistration.current());
    const active = AppState.addEventListener('change', value => {
      if (value !== 'active') return;
      tapped(Notifications.getLastNotificationResponse());
      s.retries = 0;
      refreshRegistration.current();
    });
    tapped(Notifications.getLastNotificationResponse());
    return () => { listener.remove(); device.remove(); active.remove(); reset(); lastTap = ''; };
  }, [enabled]);

  return {
    reset,
    hello() { if (enabled) view.current(inMarketplace("window.dispatchEvent(new Event('mam-hello'));")); },
    receive(data: string, url: string) {
      if (!enabled || !trustedPage(url) || typeof data !== 'string' || data.length > 200) return;
      const s = state.current;
      const ready = /^mam-ready:(guest|inbox-[a-f0-9]{64}):([a-z0-9-]{8,70})?$/i.exec(data);
      if (ready) {
        const binding = ready[1] === 'guest' ? '' : ready[1];
        s.ready = true;
        visibleThread = ready[2] || '';
        if (binding !== s.binding) {
          s.binding = binding; s.retries = 0; s.generation++;
          if (binding) register();
        }
        deliver();
      } else if (s.pending && data === 'mam-opening:' + s.pending) {
        s.pending = '';
        Notifications.clearLastNotificationResponse();
      } else if (s.binding && data === 'mam-linked:' + s.binding + ':no') {
        scheduleRetry();
      } else if (s.binding && data === 'mam-linked:' + s.binding + ':yes') {
        clearTimeout(retry.current);
      }
    },
  };
}
