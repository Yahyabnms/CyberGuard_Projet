import AsyncStorage from "@react-native-async-storage/async-storage";

export const INACTIVITY_DELAY_KEY = "@cybergard/inactivityDelay";
export const DEFAULT_INACTIVITY_DELAY_MS = 5 * 60 * 1000;

export function createInactivityPolicy(onInactive) {
  let timer = null;

  const resetActivity = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void onInactive();
    }, DEFAULT_INACTIVITY_DELAY_MS);
  };

  return {
    resetActivity,
    async getDelayMs() {
      const saved = await AsyncStorage.getItem(INACTIVITY_DELAY_KEY);
      return saved ? Number(saved) : DEFAULT_INACTIVITY_DELAY_MS;
    },
    async setDelayMs(delayMs) {
      await AsyncStorage.setItem(INACTIVITY_DELAY_KEY, String(delayMs));
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void onInactive();
      }, delayMs);
    },
  };
}
