import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { WaterGoalEditor } from '../src/components/water-goal-editor';
import { HydraTabBar, getTabBarGeometry } from '../src/components/hydra-tab-bar';
const mockSave=jest.fn(),mockPush=jest.fn();
const mockState={waterGoalMl:2000,setWaterGoal:mockSave};
jest.mock('../src/store/useAppStore',()=>({useAppStore:(selector:any)=>selector?selector(mockState):mockState,flushAppStore:jest.fn(async()=>{})}));
jest.mock('../src/i18n',()=>({useTranslation:()=>({t:(text:string,params?:Record<string,string|number>)=>text.replace(/\{(\w+)\}/g,(_,key)=>String(params?.[key]??''))})}));
jest.mock('expo-router',()=>({useRouter:()=>({push:mockPush})}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:34,left:0,right:0})}));
jest.mock('../src/components/ui/liquid-glass',()=>({useLiquidGlass:()=>true,AdaptiveGlassSurface:jest.requireActual('react-native').View}));
jest.mock('phosphor-react-native',()=>{const View=jest.requireActual('react-native').View;return{Drop:View,FireSimple:View,Plus:View,ChartBar:View,Gear:View};});
jest.mock('../src/components/ui/native-controls',()=>{
 const RN=jest.requireActual('react-native');return{
  NativeAction:({label,...props}:any)=><RN.Pressable {...props}><RN.Text>{label}</RN.Text></RN.Pressable>,
  NativeNumberField:({initialValue,onChange,...props}:any)=><RN.TextInput {...props} defaultValue={initialValue} onChangeText={onChange}/>,
 };
});
beforeEach(()=>jest.clearAllMocks());
function goal(requireChoice=false){let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(<WaterGoalEditor requireChoice={requireChoice} onSaved={jest.fn()}/>);});
 const button=(id:string)=>tree!.root.findAll(n=>n.props.testID===id && typeof n.props.onPress==='function')[0]!;return{tree:tree!,button};}
it('asks for an explicit goal choice at first launch',async()=>{
 const {tree,button}=goal(true);expect(button('water-goal-save').props.disabled).toBe(true);
 act(()=>button('water-goal-1500').props.onPress());await act(async()=>{await button('water-goal-save').props.onPress();});expect(mockSave).toHaveBeenCalledWith(1500);act(()=>tree.unmount());
});
it('does not save a partial or invalid custom draft',async()=>{
 const {tree,button}=goal();act(()=>button('water-goal-custom').props.onPress());
 const input=tree.root.findAll(n=>n.props.testID==='water-goal-input' && typeof n.props.onChange==='function')[0];act(()=>input.props.onChange('1200abc'));
 expect(button('water-goal-save').props.disabled).toBe(true);act(()=>button('water-goal-save').props.onPress());expect(mockSave).not.toHaveBeenCalled();
 act(()=>input.props.onChange('1200'));await act(async()=>{await button('water-goal-save').props.onPress();});expect(mockSave).toHaveBeenCalledWith(1200);act(()=>tree.unmount());
});
it('offers optional target-free tracking without separate fluid or life-stage controls',async()=>{
 const {tree,button}=goal();await act(async()=>{await button('water-goal-off').props.onPress();});expect(mockSave).toHaveBeenCalledWith(0);
 expect(JSON.stringify(tree.toJSON())).not.toMatch(/kafein|Gebelik|sıvı planı/);act(()=>tree.unmount());
});
test.each([[375,34,343,38],[414,34,382,38],[768,20,520,24],[320,0,288,12]])('centers tab geometry for width %s', (width,inset,expected,bottom)=>{
 expect(getTabBarGeometry(width,inset)).toEqual({width:expected,bottom});
});
test.each([0,1,3,4])('opens the shared add sheet from tab index %s without switching tabs',(activeIndex)=>{
 const navigation={emit:jest.fn(()=>({defaultPrevented:false})),navigate:jest.fn()};
 const props={state:{index:activeIndex,routes:['index','streak','add-placeholder','analytics','settings'].map(name=>({name,key:name}))},descriptors:{},navigation} as any;
 let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(<HydraTabBar {...props}/>);});
 const buttons=['index','streak','add-placeholder','analytics','settings'].map(name=>tree!.root.findAll(n=>n.props.testID==='tab-'+name && typeof n.props.onPress==='function')[0]);expect(buttons.every(Boolean)).toBe(true);
 for(const button of buttons)expect(button.props.style({pressed:false}).flex).toBe(1);
 act(()=>buttons[2].props.onPress());expect(mockPush).toHaveBeenCalledWith('/add-water');expect(navigation.navigate).not.toHaveBeenCalled();
 expect(JSON.stringify(tree!.toJSON()).match(/"weight":"fill"/g)).toHaveLength(1);
 expect(JSON.stringify(tree!.toJSON())).not.toMatch(/"children":\["(?:Su|Seri|Ekle|Analiz|Ayarlar)"\]/);
 act(()=>buttons[4].props.onPress());if(activeIndex!==4)expect(navigation.navigate).toHaveBeenCalledWith('settings',undefined);else expect(navigation.navigate).not.toHaveBeenCalled();
 act(()=>tree!.unmount());
});
