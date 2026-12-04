const {withAndroidManifest} = require('expo/config-plugins');

const captureAction = 'android.media.action.IMAGE_CAPTURE';

module.exports = function withAndroidCameraQuery(config) {
  return withAndroidManifest(config, mod => {
    const manifest = mod.modResults.manifest;
    const queries = manifest.queries ??= [];
    const hasCamera = queries.some(query =>
      query.intent?.some(intent => intent.action?.some(action => action.$['android:name'] === captureAction))
    );
    if (!hasCamera) {
      queries.push({intent: [{action: [{$: {'android:name': captureAction}}]}]});
    }
    return mod;
  });
};
