import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {prompts, type BackPrompt} from '../lib/androidBack';

type Props = {prompt: BackPrompt; decide: (id: number, confirmed: boolean) => void};

export default function BackConfirmation({prompt, decide}: Props) {
  const [title, detail] = prompts[prompt.kind];
  const exit = prompt.kind === 'exit' || prompt.kind === 'draft';
  const cancel = () => decide(prompt.id, false);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={cancel}>
      <View style={styles.overlay} accessibilityViewIsModal>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={cancel}/>
        <View style={styles.card}>
          <ScrollView bounces={false} contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            <Text style={styles.detail}>{detail}</Text>
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={cancel}
                style={({pressed}) => [styles.action, styles.stay, pressed && styles.pressed]}>
                <Text style={styles.stayText}>{exit ? 'Stay in app' : 'Keep editing'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => decide(prompt.id, true)}
                style={({pressed}) => [styles.action, styles.confirm, pressed && styles.pressed]}>
                <Text style={styles.confirmText}>{exit ? 'Exit app' : 'Discard'}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: 'rgba(8,34,71,0.50)'},
  card: {width: '100%', maxWidth: 376, maxHeight: '90%', borderRadius: 20, backgroundColor: 'white', overflow: 'hidden', elevation: 8},
  content: {padding: 22, gap: 10},
  title: {fontSize: 21, fontWeight: '700', color: '#091f43'},
  detail: {fontSize: 16, lineHeight: 23, color: '#455b76'},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10},
  action: {flexBasis: 116, flexGrow: 1, minHeight: 48, borderRadius: 11, padding: 10, alignItems: 'center', justifyContent: 'center'},
  stay: {backgroundColor: '#0c345f'},
  confirm: {backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#ff7800'},
  pressed: {opacity: 0.7},
  stayText: {fontSize: 16, fontWeight: '700', textAlign: 'center', color: 'white'},
  confirmText: {fontSize: 16, fontWeight: '700', textAlign: 'center', color: '#091f43'},
});
