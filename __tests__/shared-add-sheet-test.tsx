import React from 'react';
import renderer, { act } from 'react-test-renderer';
import AddEntryScreen from '../src/app/add-water';
import { QuickAddBridge } from '../src/components/quick-add-bridge';
const mockPush=jest.fn(),mockBack=jest.fn(),mockAdd=jest.fn(),mockReplace=jest.fn();
let mockParams: {openWaterEntry?: string} = {};
let mockPathname='/settings',mockNavigationKey:string|undefined='root';
const mockClear=jest.fn((value:boolean)=>{mockState.showQuickAddModal=value;});
const mockState={addWater:mockAdd,showQuickAddModal:false,setShowQuickAddModal:mockClear,hasHydrated:true,isOnboarded:true};
jest.mock('../src/store/useAppStore',()=>({useAppStore:(selector:any)=>selector?selector(mockState):mockState,flushAppStore:jest.fn(async()=>{})}));
jest.mock('expo-router',()=>({useRouter:()=>({push:mockPush,back:mockBack,replace:mockReplace}),useGlobalSearchParams:()=>mockParams,usePathname:()=>mockPathname,useRootNavigationState:()=>({key:mockNavigationKey})}));
jest.mock('../src/i18n',()=>({useTranslation:()=>({t:(text:string)=>text})}));
jest.mock('phosphor-react-native',()=>({Drop:jest.requireActual('react-native').View}));
jest.mock('@expo/ui/community/segmented-control',()=>({SegmentedControl:jest.requireActual('react-native').View}));
jest.mock('../src/components/exercise-entry-form',()=>({ExerciseEntryForm:({onSaved}:any)=><MockExercise onSaved={onSaved}/> }));
const MockExercise=(props:any)=><>{props.children}</>;
jest.mock('../src/components/ui/native-controls',()=>{const RN=jest.requireActual('react-native');return{
 NativeAction:({label,...props}:any)=><RN.Pressable {...props}><RN.Text>{label}</RN.Text></RN.Pressable>,
 NativeNumberField:({initialValue,onChange,...props}:any)=><RN.TextInput {...props} defaultValue={initialValue} onChangeText={onChange}/>};});
function render(element:React.ReactElement){let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(element);});return tree!;}
beforeEach(()=>{jest.clearAllMocks();mockParams={};mockPathname='/settings';mockNavigationKey='root';Object.assign(mockState,{showQuickAddModal:false,hasHydrated:true,isOnboarded:true});});

it('anchors a widget entry in the normal app before opening the water sheet',()=>{
 mockParams={openWaterEntry:'1'};const tree=render(<QuickAddBridge/>);
 expect(mockReplace).toHaveBeenCalledWith('/(tabs)');expect(mockClear).toHaveBeenCalledWith(true);
 mockParams={};mockPathname='/';act(()=>tree.update(<QuickAddBridge/>));
 expect(mockPush).toHaveBeenCalledWith('/add-water');expect(mockPush).toHaveBeenCalledTimes(1);act(()=>tree.unmount());
});

it('waits for the widget home navigation to settle when an add request is already pending',()=>{
 mockParams={openWaterEntry:'1'};mockState.showQuickAddModal=true;const tree=render(<QuickAddBridge/>);
 expect(mockPush).not.toHaveBeenCalled();
 mockParams={};mockPathname='/';act(()=>tree.update(<QuickAddBridge/>));
 expect(mockPush).toHaveBeenCalledTimes(1);act(()=>tree.unmount());
});
test.each(['/','/streak','/analytics','/settings'])('handles legacy open requests globally from %s',(path)=>{
 mockPathname=path;mockState.showQuickAddModal=true;const tree=render(<QuickAddBridge/>);
 expect(mockClear).toHaveBeenCalledWith(false);expect(mockPush).toHaveBeenCalledTimes(1);expect(mockPush).toHaveBeenCalledWith('/add-water');act(()=>tree.unmount());
});
it('clears a stale request without opening a second add sheet',()=>{
 mockPathname='/add-water';mockState.showQuickAddModal=true;const tree=render(<QuickAddBridge/>);
 expect(mockClear).toHaveBeenCalledWith(false);expect(mockPush).not.toHaveBeenCalled();act(()=>tree.unmount());
});
it('waits for the root navigator instead of navigating before mount',()=>{
 mockState.showQuickAddModal=true;mockNavigationKey=undefined;const tree=render(<QuickAddBridge/>);
 expect(mockPush).not.toHaveBeenCalled();expect(mockClear).not.toHaveBeenCalled();mockNavigationKey='root';
 act(()=>tree.update(<QuickAddBridge/>));expect(mockPush).toHaveBeenCalledTimes(1);act(()=>tree.unmount());
});
it('offers only water and exercise, keeps water drafts while switching, and dismisses on save',async()=>{
 const tree=render(<AddEntryScreen/>);
 const select=(index:number)=>tree.root.findAll(n=>n.props.testID==='entry-type-'+index&&typeof n.props.onPress==='function')[0];
 expect(select(0)).toBeTruthy();expect(select(1)).toBeTruthy();expect(JSON.stringify(tree.toJSON())).not.toContain('İçecek');
 const input=tree.root.findAll(n=>n.props.testID==='custom-water-input'&&typeof n.props.onChangeText==='function')[0];act(()=>input.props.onChangeText('350'));
 act(()=>select(1).props.onPress());
 expect(tree.root.findAll(n=>n.props.testID==='exercise-entry-panel')[0].props.style.display).toBe('flex');
 expect(tree.root.findAll(n=>n.props.testID==='water-entry-panel')[0].props.style.display).toBe('none');
 act(()=>select(0).props.onPress());
 await act(async()=>{await tree.root.findAll(n=>n.props.testID==='custom-water-save'&&typeof n.props.onPress==='function')[0].props.onPress();});
 expect(mockAdd).toHaveBeenCalledWith(350);expect(mockBack).toHaveBeenCalledTimes(1);act(()=>tree.unmount());
});
it('returns to the originating tab after saving exercise without pushing another route',()=>{
 const tree=render(<AddEntryScreen/>);act(()=>tree.root.findAll(n=>n.props.testID==='entry-type-1'&&typeof n.props.onPress==='function')[0].props.onPress());
 act(()=>tree.root.findByType(MockExercise).props.onSaved());expect(mockBack).toHaveBeenCalledTimes(1);expect(mockPush).not.toHaveBeenCalled();act(()=>tree.unmount());
});
