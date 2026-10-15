import { useAppStore, getLogicalDate, flushAppStore, type BeverageLog } from '../src/store/useAppStore';
import { zustandStorage } from '../src/db/storage';
import { HydrationEngine } from '../src/core/ai/hydrationEngine';

jest.mock('../src/db/storage', () => {
  const values = new Map<string, string>();
  return { zustandStorage: {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { values.delete(key); }),
  } };
});
const coffee = (amountMl: number) => ({
  beverageId: 'filter_coffee', beverageName: 'Filtre Kahve', emoji: '☕',
  quantity: 1, waterCompensation: 999, amountMl,
});
const legacy: BeverageLog = {
  id: 'old', beverageId: 'wine', beverageName: 'Şarap', emoji: '🍷',
  quantity: 1, waterCompensation: 150, timestamp: 1,
};
const yesterday = () => {
  const date = new Date(getLogicalDate() + 'T12:00:00');
  date.setDate(date.getDate() - 1);
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
};

beforeEach(async () => {
  await useAppStore.persist.rehydrate();
  useAppStore.getState().resetAll();
});

it('adds water and measured non-alcoholic drinks to progress, not the target', () => {
  useAppStore.getState().addWater(250);
  useAppStore.getState().addBeverage(coffee(240));
  const state = useAppStore.getState();
  expect(state.consumed).toBe(490);
  expect(state.todayLogs[0].amount).toBe(250);
  expect(state.todayBeverageLogs[0].amountMl).toBe(240);
  expect(state.todayBeverageLogs[0].waterCompensation).toBe(0);
  expect(state.dailyGoal).toBe(2000);
});
test.each(['beer', 'wine', 'spirit'])('logs %s without credit or automatic target penalty', (beverageId) => {
  useAppStore.getState().addBeverage({ ...coffee(330), beverageId });
  expect(useAppStore.getState().consumed).toBe(0);
  expect(useAppStore.getState().dailyGoal).toBe(2000);
  expect(useAppStore.getState().todayBeverageLogs).toHaveLength(1);
});
test.each([NaN, Infinity, -10, 0, 5001])('rejects invalid volume %s', (amount) => {
  useAppStore.getState().addBeverage(coffee(amount));
  expect(useAppStore.getState().todayBeverageLogs).toHaveLength(0);
  expect(useAppStore.getState().consumed).toBe(0);
});
it('rejects unknown drink IDs', () => {
  useAppStore.getState().addBeverage({ ...coffee(100), beverageId: 'unknown' });
  expect(useAppStore.getState().consumed).toBe(0);
});
it('removes a beverage once and updates goal completion/streak', () => {
  useAppStore.getState().addWater(1800);
  useAppStore.getState().addBeverage(coffee(240));
  expect(useAppStore.getState().todayGoalMet).toBe(true);
  const id = useAppStore.getState().todayBeverageLogs[0].id;
  useAppStore.getState().removeBeverage(id);
  useAppStore.getState().removeBeverage(id);
  expect(useAppStore.getState().consumed).toBe(1800);
  expect(useAppStore.getState().todayGoalMet).toBe(false);
  expect(useAppStore.getState().currentStreak).toBe(0);
});
it('persists the schema version and does not count a drink twice on rehydration', async () => {
  useAppStore.getState().addWater(250);
  useAppStore.getState().addBeverage(coffee(240));
  await flushAppStore();
  const saved = JSON.parse(String(await zustandStorage.getItem('hydra-app-storage')));
  expect(saved.version).toBe(2);
  useAppStore.setState({ consumed: 0, todayBeverageLogs: [] });
  await zustandStorage.setItem('hydra-app-storage', JSON.stringify(saved));
  await useAppStore.persist.rehydrate();
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().consumed).toBe(490);
});
it('migrates current-day legacy records without inventing volumes or rewriting history', async () => {
  const history = [{
    date: yesterday(), consumed: 2200, goal: 2150, baseGoal: 2000,
    logs: [], beverageLogs: [legacy], exerciseLogs: [],
  }];
  await zustandStorage.setItem('hydra-app-storage', JSON.stringify({ version: 0, state: {
    ...useAppStore.getState(), consumed: 2000, dailyGoal: 2150,
    todayBeverageLogs: [legacy], history, lastResetDate: getLogicalDate(),
  } }));
  await useAppStore.persist.rehydrate();
  const state = useAppStore.getState();
  expect(state.consumed).toBe(2000);
  expect(state.dailyGoal).toBe(2150); // Preserve this day's old effective plan.
  expect(state.todayGoalMet).toBe(false); // Migration does not create achievements.
  expect(state.currentStreak).toBe(0);
  expect(state.todayBeverageLogs[0].amountMl).toBeUndefined();
  expect(state.history).toEqual(history);
  state.removeBeverage('old');
  expect(useAppStore.getState().consumed).toBe(2000);
  expect(HydrationEngine.calculateBeverageCompensation([legacy])).toBe(0);
});
it('archives old-version past days with legacy semantics before a new entry', async () => {
  await zustandStorage.setItem('hydra-app-storage', JSON.stringify({ version: 0, state: {
    ...useAppStore.getState(), consumed: 1000, dailyGoal: 2150, todayBeverageLogs: [legacy],
    lastResetDate: yesterday(),
  } }));
  await useAppStore.persist.rehydrate();
  useAppStore.getState().addBeverage(coffee(240));
  const state = useAppStore.getState();
  expect(state.history[0].consumed).toBe(1000);
  expect(state.history[0].goal).toBe(2150);
  expect(state.history[0].intakeVersion).toBeUndefined();
  expect(state.consumed).toBe(240);
  expect(state.dailyGoal).toBe(2000);
  expect(state.intakeVersion).toBe(1);
});
it('archives new total-fluid days and resets without leaking beverage intake', () => {
  useAppStore.getState().addWater(250);
  useAppStore.getState().addBeverage(coffee(240));
  useAppStore.setState({ lastResetDate: yesterday() });
  useAppStore.getState().checkAndResetDay();
  const state = useAppStore.getState();
  expect(state.history[0].consumed).toBe(490);
  expect(state.history[0].intakeVersion).toBe(1);
  expect(state.history[0].beverageLogs[0].amountMl).toBe(240);
  expect(state.consumed).toBe(0);
  expect(state.todayBeverageLogs).toEqual([]);
  expect(state.todayGoalMet).toBe(false);
});
it('does not inflate the target to match excess intake when weather updates', () => {
  useAppStore.getState().addWater(2500);
  useAppStore.getState().applyLocationWeather({
    location: { latitude: 41, longitude: 29, accuracy: 10, observedAt: Date.now() },
    temperature: 20, humidity: 50, apparentTemperature: 20,
  });
  expect(useAppStore.getState().dailyGoal).toBe(2000);
  expect(useAppStore.getState().consumed).toBe(2500);
});

it('uses the new reference after day rollover, preserving previous effective and base goals', async () => {
  const existing=useAppStore.getState();
  await zustandStorage.setItem('hydra-app-storage', JSON.stringify({version:1,state:{...existing,
    userProfile:{...existing.userProfile,age:24,gender:'male',weight:83},
    consumed:2800,baseGoal:2500,dailyGoal:2700,todayGoalMet:true,currentStreak:5,longestStreak:8,
    lastGoalMetDate:getLogicalDate(),backgroundLocationEnabled:true,weatherAdjustmentMl:200 }}));
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({dailyGoal:2700,todayGoalMet:true,currentStreak:5,longestStreak:8,backgroundLocationEnabled:false,weatherAdjustmentMl:0});
  useAppStore.getState().addBeverage(coffee(100));
  expect(useAppStore.getState().dailyGoal).toBe(2700);
  useAppStore.setState({lastResetDate:yesterday()});
  useAppStore.getState().checkAndResetDay();
  expect(useAppStore.getState().history[0]).toMatchObject({goal:2700,baseGoal:2500});
  expect(useAppStore.getState()).toMatchObject({dailyGoal:2000,baseGoal:2000,planVersion:2});
});
it('does not let weather or legacy exercise estimates override a manually set fluid plan', () => {
  useAppStore.getState().setManualFluidGoal(1200);
  useAppStore.getState().addExercise({exerciseId:'running',exerciseName:'Koşu',emoji:'',durationMinutes:30,waterCompensation:500});
  expect(useAppStore.getState().todayExerciseLogs[0].waterCompensation).toBe(0);
  useAppStore.getState().applyLocationWeather({location:{latitude:40,longitude:29,accuracy:null,observedAt:Date.now()},temperature:40,humidity:85,apparentTemperature:48,
    plan:{date:getLogicalDate(),slots:[],adjustmentMl:750,revisionDeltaMl:750,revisionReason:'daily-plan',updatedAt:Date.now()}});
  expect(useAppStore.getState().dailyGoal).toBe(1200);
  expect(useAppStore.getState().weatherAdjustmentMl).toBe(0);
  useAppStore.getState().updateProfile({weight:120,activityLevel:'very_active'});
  expect(useAppStore.getState().dailyGoal).toBe(1200);
});
it('keeps a plain-water habit separate from fluid progress and notifications', () => {
  useAppStore.getState().setWaterHabitGoal(1000);
  useAppStore.getState().addBeverage(coffee(600));
  expect(useAppStore.getState().todayLogs).toHaveLength(0);
  expect(useAppStore.getState().consumed).toBe(600);
  expect(useAppStore.getState().waterHabitGoalMl).toBe(1000);
  expect(useAppStore.getState().dailyGoal).toBe(2000);
  useAppStore.getState().setManualFluidGoal(0);
  useAppStore.getState().addWater(250);
  expect(useAppStore.getState().todayGoalMet).toBe(false);
});

it('does not change a preserved day’s plan when only city or sleep preferences change', async () => {
  const existing=useAppStore.getState();
  await zustandStorage.setItem('hydra-app-storage',JSON.stringify({version:1,state:{...existing,
    userProfile:{...existing.userProfile,age:24,gender:'male'},baseGoal:2500,dailyGoal:2700}}));
  await useAppStore.persist.rehydrate();
  useAppStore.getState().updateProfile({city:'Bursa',wakeUpTime:'08:00'});
  expect(useAppStore.getState().dailyGoal).toBe(2700);
  expect(useAppStore.getState().planVersion).toBeUndefined();
});
it('does not truncate a legitimate long streak to the 30-day archive window at rollover', () => {
  useAppStore.setState({lastResetDate:yesterday(),consumed:2000,dailyGoal:2000,todayGoalMet:true,currentStreak:100,longestStreak:100});
  useAppStore.getState().checkAndResetDay();
  expect(useAppStore.getState().currentStreak).toBe(100);
  expect(useAppStore.getState().longestStreak).toBe(100);
});
