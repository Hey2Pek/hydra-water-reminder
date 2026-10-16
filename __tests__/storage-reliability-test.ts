import { createReliableStorage } from '../src/db/storage';
jest.mock('@react-native-async-storage/async-storage',()=>({getItem:jest.fn(async()=>null),setItem:jest.fn(async()=>{}),removeItem:jest.fn(async()=>{})}));
const document = (count: number) => JSON.stringify({state:{count},version:3});
function setup() {
  const values = new Map<string,string>([['app',document(10)]]);
  const backend = {
    getItem: jest.fn(async (key:string) => values.get(key) ?? null),
    setItem: jest.fn(async (key:string,value:string) => { values.set(key,value); }),
    removeItem: jest.fn(async (key:string) => { values.delete(key); }),
  };
  return {backend,values,...createReliableStorage(backend)};
}
it('does not overwrite existing data before a successful first read',async()=>{
  const s=setup(); await s.storage.setItem('app',document(0));
  expect(s.backend.setItem).not.toHaveBeenCalled();expect(s.values.get('app')).toBe(document(10));
});
it('reports read failure, blocks default writes, and recovers without resetting data',async()=>{
  const s=setup();s.backend.getItem.mockRejectedValueOnce(new Error('disk'));
  await expect(s.storage.getItem('app')).rejects.toThrow();
  await s.storage.setItem('app',document(0));expect(s.backend.setItem).not.toHaveBeenCalled();
  expect(s.getSnapshot()).toEqual({app:'read'});
  expect(await s.storage.getItem('app')).toBe(document(10));expect(s.getSnapshot()).toEqual({});
});
it('preserves malformed saved documents instead of overwriting them',async()=>{
  const s=setup();s.values.set('app','broken JSON');await expect(s.storage.getItem('app')).rejects.toThrow();
  await s.storage.setItem('app',document(0));expect(s.values.get('app')).toBe('broken JSON');
});
it('surfaces failed writes and retries the latest snapshot',async()=>{
  const s=setup();await s.storage.getItem('app');s.backend.setItem.mockRejectedValue(new Error('full'));
  await s.storage.setItem('app',document(11));await s.storage.setItem('app',document(12));
  await expect(s.flush()).rejects.toThrow();expect(s.getSnapshot()).toEqual({app:'write'});
  s.backend.setItem.mockImplementation(async(key,value)=>{s.values.set(key,value);});
  await s.retry();expect(s.values.get('app')).toBe(document(12));expect(s.getSnapshot()).toEqual({});
});
it('serializes rapid saves so an older write cannot finish after a newer one',async()=>{
  const s=setup();await s.storage.getItem('app');const order:number[]=[];
  s.backend.setItem.mockImplementation(async(key,value)=>{await Promise.resolve();order.push(JSON.parse(value).state.count);s.values.set(key,value);});
  await Promise.all([s.storage.setItem('app',document(11)),s.storage.setItem('app',document(12))]);
  expect(order).toEqual([11,12]);expect(s.values.get('app')).toBe(document(12));
});
it('keeps deletion failures visible and retries removal',async()=>{
  const s=setup();await s.storage.getItem('app');s.backend.removeItem.mockRejectedValueOnce(new Error('disk'));
  await s.storage.removeItem('app');await expect(s.flush()).rejects.toThrow();
  await s.retry();expect(s.values.has('app')).toBe(false);
});
it('retains a failed request even when consecutive snapshots are identical',async()=>{
  const s=setup();await s.storage.getItem('app');s.backend.setItem.mockResolvedValueOnce().mockRejectedValueOnce(new Error('disk'));
  await Promise.all([s.storage.setItem('app',document(11)),s.storage.setItem('app',document(11))]);
  await expect(s.flush()).rejects.toThrow();await s.retry();expect(s.getSnapshot()).toEqual({});
});
