const {withAndroidManifest} = require('expo/config-plugins');

module.exports = function withOptionalMicrophone(config) {
  return withAndroidManifest(config, mod => {
    // RECORD_AUDIO enables voice notes. Users without a microphone can still
    // send text, share photos, request quotes and make offers.
    const features = mod.modResults.manifest['uses-feature'] ??= [];
    const name = 'android.hardware.microphone';
    const existing = features.find(feature => feature.$['android:name'] === name);
    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      features.push({$: {'android:name': name, 'android:required': 'false'}});
    }
    return mod;
  });
};
