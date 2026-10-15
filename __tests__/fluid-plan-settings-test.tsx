import React from 'react';
import { TextInput, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { FluidPlanSettings } from '../src/components/FluidPlanSettings';
const mockSetGoal=jest.fn(),mockSetWater=jest.fn(),mockUpdate=jest.fn();
const mockState={ userProfile:{age:24,lifeStage:'standard'},manualFluidGoalMl:null,waterHabitGoalMl:null,
 setManualFluidGoal:mockSetGoal,setWaterHabitGoal:mockSetWater,updateProfile:mockUpdate };
jest.mock('../src/store/useAppStore',()=>({ useAppStore:(selector:any)=>selector(mockState) }));
jest.mock('../src/i18n',()=>({ useTranslation:()=>({t:(text:string)=>text}) }));
jest.mock('@expo/ui',()=>{
 const React=jest.requireActual<typeof import('react')>('react');
 const RN=jest.requireActual<typeof import('react-native')>('react-native');
 return {Host:RN.View,Column:RN.View,useNativeState:(initial:string)=>React.useRef({value:initial}).current,
  TextInput:({value,onChangeText,...props}:any)=><RN.TextInput {...props} value={value.value} onChangeText={(text:string)=>{value.value=text;onChangeText(text);}} />,
  Button:({label,...props}:any)=><RN.TouchableOpacity {...props}><RN.Text>{label}</RN.Text></RN.TouchableOpacity>};
});
beforeEach(()=>{mockSetGoal.mockClear();mockSetWater.mockClear();mockUpdate.mockClear();});
function mount(){let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(<FluidPlanSettings/>);});
 const button=(id:string)=>tree!.root.findAllByType(TouchableOpacity).find(n=>n.props.testID===id)!;
 const input=(id:string)=>tree!.root.findAllByType(TextInput).find(n=>n.props.testID===id)!;
 act(()=>button('plan-expand').props.onPress());return {tree:tree!,button,input};}
it('preserves invalid manual drafts and saves only complete valid amounts',()=>{
 const {tree,button,input}=mount();
 act(()=>input('manual-fluid-goal').props.onChangeText('1200abc'));
 expect(input('manual-fluid-goal').props.value).toBe('1200abc');
 expect(button('plan-save').props.disabled).toBe(true);
 act(()=>button('plan-save').props.onPress());expect(mockSetGoal).not.toHaveBeenCalled();
 act(()=>input('manual-fluid-goal').props.onChangeText('1200'));
 expect(button('plan-save').props.disabled).toBe(false);
 act(()=>button('plan-save').props.onPress());expect(mockSetGoal).toHaveBeenCalledWith(1200);
 act(()=>tree.unmount());
});
it('supports tracking-only and returning to the reference without overwriting a water habit',()=>{
 const {tree,button}=mount();
 act(()=>button('plan-tracking').props.onPress());expect(mockSetGoal).toHaveBeenLastCalledWith(0);
 act(()=>button('plan-reference').props.onPress());expect(mockSetGoal).toHaveBeenLastCalledWith(null);
 expect(mockSetWater).not.toHaveBeenCalled();act(()=>tree.unmount());
});
it('saves an independent optional water habit, never a new fluid debt',()=>{
 const {tree,button,input}=mount();
 act(()=>input('water-habit-goal').props.onChangeText('1000'));
 act(()=>button('water-habit-save').props.onPress());expect(mockSetWater).toHaveBeenLastCalledWith(1000);
 expect(mockSetGoal).not.toHaveBeenCalled();
 act(()=>button('water-habit-off').props.onPress());expect(mockSetWater).toHaveBeenLastCalledWith(null);
 act(()=>tree.unmount());
});
