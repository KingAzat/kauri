import * as LocalAuthentication from 'expo-local-authentication';

export async function isBiometricAvailable(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;
    return await LocalAuthentication.isEnrolledAsync();
  } catch {
    return false;
  }
}

export async function authenticateUser(): Promise<boolean> {
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Déverrouiller Kauri',
      cancelLabel: 'Annuler',
      fallbackLabel: 'Utiliser le code',
      disableDeviceFallback: false,
    });
    return res.success;
  } catch {
    return false;
  }
}
