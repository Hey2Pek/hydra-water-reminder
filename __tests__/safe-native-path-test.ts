import { redirectSystemPath } from '../src/app/+native-intent';
test.each([true, false])('widget links open the normal app behind the entry sheet (initial=%s)', initial => {
  for (const path of ['hydraapp:///add-water', '/add-water', 'hydraapp://add-water', 'hydraapp:///?openWaterEntry=1']) {
    expect(redirectSystemPath({ path, initial })).toBe('/(tabs)?openWaterEntry=1');
  }
});
test.each([true,false])('preserves valid native paths and Unicode encoding (initial=%s)',initial=>{
  for(const path of ['/', '/settings', 'exp://127.0.0.1:8081/--/settings', '/settings?name=%C4%B0stanbul&x=a%26b']){
    expect(redirectSystemPath({path,initial})).toBe(path);
  }
});
test.each(['', '/settings?x=%', '/settings?x=%FF', '/settings?x=%C2'.repeat(100), '/settings?x='+ '%00'.repeat(1000), '/settings\n'])('safely rejects malformed or oversized native intent %s',path=>{
  expect(redirectSystemPath({path,initial:true})).toBe('/');
});
