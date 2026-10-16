import React from 'react';
import renderer,{act} from 'react-test-renderer';
import { WaterEntryForm } from '../src/components/water-entry-form';
import { flushAppStore } from '../src/store/useAppStore';
const mockAdd=jest.fn();
jest.mock('../src/store/useAppStore',()=>({useAppStore:(selector:any)=>selector({addWater:mockAdd}),flushAppStore:jest.fn()}));
jest.mock('../src/i18n',()=>({useTranslation:()=>({t:(s:string)=>s})}));
jest.mock('phosphor-react-native',()=>({Drop:jest.requireActual('react-native').View}));
jest.mock('../src/components/ui/native-controls',()=>{const RN=jest.requireActual('react-native');return{
 NativeAction:({label,...props}:any)=><RN.Pressable {...props}><RN.Text>{label}</RN.Text></RN.Pressable>,
 NativeNumberField:()=>null};});
it('keeps the form on failed persistence and retries without double-counting water',async()=>{
  const done=jest.fn();jest.mocked(flushAppStore).mockRejectedValueOnce(new Error('full')).mockResolvedValueOnce();
  let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(<WaterEntryForm onSaved={done}/>);});
  const button=(id:string)=>tree!.root.findAll(n=>n.props.testID===id&&typeof n.props.onPress==='function')[0];
  await act(async()=>{await button('quick-water-250').props.onPress();});
  expect(mockAdd).toHaveBeenCalledTimes(1);expect(done).not.toHaveBeenCalled();expect(button('quick-water-250').props.disabled).toBe(true);
  await act(async()=>{await button('custom-water-save').props.onPress();});
  expect(mockAdd).toHaveBeenCalledTimes(1);expect(done).toHaveBeenCalledTimes(1);act(()=>tree!.unmount());
});
