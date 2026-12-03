import {useRef, useState} from 'react';
import {Redirect} from 'expo-router';
import {KeyboardAvoidingView, Platform, Text, TextInput} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import {useSession} from '../lib/session';
import {IS_QA_ENVIRONMENT, PUBLIC_ORIGIN} from '../lib/links';
import {Action, Notice, Screen, TestEnvironmentNotice, styles} from '../components/ui';
export default function Login() {
  const {signIn, token} = useSession();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const pending = useRef(false);
  if (token) return <Redirect href="/(tabs)"/>;
  async function submit() {
    if (pending.current) return;
    if (!email.trim() || !password) {setError('Enter your email and password.'); return;}
    pending.current = true; setBusy(true); setError('');
    try {await signIn(email, password); setPassword('');}
    catch (cause) {setError(cause instanceof Error ? cause.message : 'Unable to sign in.');}
    finally {pending.current = false; setBusy(false);}
  }
  return <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Screen>
    <Text style={styles.heading}>{IS_QA_ENVIRONMENT ? 'Sign in to testing' : 'Welcome back'}</Text>
    <Text style={styles.body}>{IS_QA_ENVIRONMENT ? 'Use your supplied customer or transporter test account. Your usual MoveAMotor account is separate.' : 'Use your existing MoveAMotor customer or transporter account.'}</Text>
    <TestEnvironmentNotice/>
    <Text style={styles.label}>Email</Text><TextInput accessibilityLabel="Email" style={styles.input} value={email} onChangeText={setEmail} editable={!busy} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"/>
    <Text style={styles.label}>Password</Text><TextInput accessibilityLabel="Password" style={styles.input} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={() => void submit()}/>
    <Notice text={error}/><Action title={busy ? 'Signing in…' : 'Sign in'} disabled={busy} onPress={() => void submit()}/>
    {!IS_QA_ENVIRONMENT && <Action title="Forgot password?" secondary onPress={() => void WebBrowser.openBrowserAsync(`${PUBLIC_ORIGIN}/forgot-password`)}/>}
  </Screen></KeyboardAvoidingView>;
}
