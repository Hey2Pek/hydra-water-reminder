import { privacyPolicy } from '../src/core/privacy-policy';
import { REMINDER_MESSAGES, REMINDER_TITLE } from '../src/core/notifications/reminder-plan';
import { english } from '../src/i18n/translations';
it('provides matching offline Turkish and English privacy sections and verified web paths',()=>{
  expect(privacyPolicy.tr.sections).toHaveLength(privacyPolicy.en.sections.length);
  expect(privacyPolicy.tr.url).toBe('https://emirhan-guler.com/apps/hydra/privacy/');
  expect(privacyPolicy.en.url).toBe('https://emirhan-guler.com/en/apps/hydra/privacy/');
  for(const policy of Object.values(privacyPolicy)){
    expect(policy.sections.flat().join(' ')).toContain('Apple WeatherKit');
    expect(policy.sections.flat().join(' ')).toContain('Apple MapKit');
    expect(policy.sections.flat().join(' ')).not.toMatch(/Open-Meteo|90 days|90 gün/);
    expect(policy.sections.flat().join(' ')).toContain('emrhngler@gmail.com');
    expect(policy.sections.flat().join(' ')).toContain('30');
  }
});
it('discloses profile calculation, Apple city search and separate Apple data handling in both languages',()=>{
  const tr = privacyPolicy.tr.sections.flat().join(' ');
  const en = privacyPolicy.en.sections.flat().join(' ');
  expect(tr).toMatch(/Yaş, cinsiyet, isteğe bağlı kilo\/boy/);
  expect(en).toMatch(/Age, gender, optional weight\/height/);
  expect(tr).toContain('şehir araması');
  expect(en).toContain('city search');
  expect(tr).toContain('Apple’ın sunucu günlüklerine erişmez');
  expect(en).toContain('cannot access Apple’s server logs');
  expect(tr).toContain('Profili ve Verileri Sıfırla');
  expect(en).toContain(english['Profili ve Verileri Sıfırla']);
});
it('has neutral English copy for every active reminder, not a fallback to legacy progress copy',()=>{
  expect(english[REMINDER_TITLE]).toBe('A water break 💧');
  for(const message of REMINDER_MESSAGES){expect(english[message]).toBeTruthy();expect(english[message]).not.toMatch(/close to|almost|one more|remaining/i);}
});
