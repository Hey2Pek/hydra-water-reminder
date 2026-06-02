import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StateStorage } from 'zustand/middleware';

const isWeb = Platform.OS === 'web';

export const zustandStorage: StateStorage = {
  setItem: async (name, value) => {
    if (isWeb) {
      try {
        window.localStorage.setItem(name, value);
      } catch (e) {
        // ignore
      }
    } else {
      try {
        await AsyncStorage.setItem(name, value);
      } catch (e) {
        // ignore
      }
    }
  },
  getItem: async (name) => {
    if (isWeb) {
      try {
        return window.localStorage.getItem(name) ?? null;
      } catch (e) {
        return null;
      }
    } else {
      try {
        const value = await AsyncStorage.getItem(name);
        return value ?? null;
      } catch (e) {
        return null;
      }
    }
  },
  removeItem: async (name) => {
    if (isWeb) {
      try {
        window.localStorage.removeItem(name);
      } catch (e) {
        // ignore
      }
    } else {
      try {
        await AsyncStorage.removeItem(name);
      } catch (e) {
        // ignore
      }
    }
  },
};

