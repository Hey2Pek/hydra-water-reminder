import { fetchHourlyWeatherForCoordinates } from '../src/core/weather/weatherService';
import { fetch } from 'expo/fetch';
jest.mock('expo/fetch',()=>({fetch:jest.fn()}));
const reply=(humidity=85)=>({ok:true,json:async()=>({current:{time:1700000000,temperature_2m:35,relative_humidity_2m:humidity,apparent_temperature:42}})});
beforeEach(()=>jest.mocked(fetch).mockReset());
it('accepts current weather without requiring an unused hourly exposure forecast',async()=>{
 jest.mocked(fetch).mockResolvedValue(reply() as any);
 const weather=await fetchHourlyWeatherForCoordinates(40,29);
 expect(weather.current).toMatchObject({temperature:35,humidity:85,apparentTemperature:42,timestamp:1700000000000});
 expect(weather.hourly).toEqual([]);
 expect(String(jest.mocked(fetch).mock.calls[0][0])).not.toContain('hourly=');
});
it('rejects invalid humidity rather than creating a false weather warning',async()=>{
 jest.mocked(fetch).mockResolvedValue(reply(101) as any);
 await expect(fetchHourlyWeatherForCoordinates(40,29)).rejects.toMatchObject({code:'invalid-response'});
});
it('preserves cancellation and handles unavailable weather without a numeric target change',async()=>{
 const error=new Error('Aborted');error.name='AbortError';
 jest.mocked(fetch).mockRejectedValue(error);
 await expect(fetchHourlyWeatherForCoordinates(40,29)).rejects.toMatchObject({name:'AbortError'});
 jest.mocked(fetch).mockRejectedValue(Error('Offline'));
 await expect(fetchHourlyWeatherForCoordinates(40,29)).rejects.toMatchObject({code:'network'});
});

it('does not label a response with a missing observation time as fresh',async()=>{
 jest.mocked(fetch).mockResolvedValue({ok:true,json:async()=>({current:{temperature_2m:35,relative_humidity_2m:85,apparent_temperature:42}})} as any);
 await expect(fetchHourlyWeatherForCoordinates(40,29)).rejects.toMatchObject({code:'invalid-response'});
});
it('rejects out-of-range coordinates before making a request',async()=>{
 await expect(fetchHourlyWeatherForCoordinates(91,29)).rejects.toMatchObject({code:'invalid-response'});
 expect(fetch).not.toHaveBeenCalled();
});
