// EAS supplies the Android app's Firebase client file at build time.
// The FCM sending key is separate and stays in Expo's credentials service.
module.exports = ({config}) => {
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  if (process.env.EAS_BUILD_PLATFORM === 'android' && process.env.EAS_BUILD_PROFILE === 'production' && !googleServicesFile) {
    throw new Error('Set GOOGLE_SERVICES_JSON to the MoveAMotor Firebase Android client file in EAS production.');
  }
  if (!googleServicesFile) return config;
  return {...config, android: {...config.android, googleServicesFile}};
};
