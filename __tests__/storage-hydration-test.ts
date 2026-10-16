import { useAppStore, ensureAppStoreHydrated, flushAppStore, getLogicalDate } from '../src/store/useAppStore';
import { storageHealth } from '../src/db/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
let mockReadFails = true;
const mockValues = new Map<string,string>();
jest.mock('@react-native-async-storage/async-storage',()=>({
  getItem:jest.fn(async(key:string)=>{if(mockReadFails)throw new Error('disk');return mockValues.get(key)??null;}),
  setItem:jest.fn(async(key:string,value:string)=>{mockValues.set(key,value);}),
  removeItem:jest.fn(async(key:string)=>{mockValues.delete(key);}),
}));
it('keeps startup unhydrated on a read failure and restores saved water on retry',async()=>{
  const saved=JSON.stringify({version:3,state:{lastResetDate:getLogicalDate(),consumed:700,
    todayLogs:[{id:'saved',amount:700,timestamp:1}],isOnboarded:true,waterGoalMl:2000,dailyGoal:2000}});
  mockValues.set('hydra-app-storage',saved);
  await expect(ensureAppStoreHydrated()).rejects.toThrow();
  expect(useAppStore.getState().hasHydrated).toBe(false);
  expect(storageHealth.getSnapshot()['hydra-app-storage']).toBe('read');
  useAppStore.getState().checkAndResetDay();
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();expect(mockValues.get('hydra-app-storage')).toBe(saved);
  mockReadFails=false;await ensureAppStoreHydrated();
  expect(useAppStore.getState()).toMatchObject({hasHydrated:true,consumed:700,isOnboarded:true});
  useAppStore.getState().addWater(250);await flushAppStore();
  expect(JSON.parse(mockValues.get('hydra-app-storage')!).state.consumed).toBe(950);
});
