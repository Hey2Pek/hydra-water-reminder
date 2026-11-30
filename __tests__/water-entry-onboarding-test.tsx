import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { WaterEntryForm } from '../src/components/water-entry-form';
import GoalScreen from '../src/app/(onboarding)/physical';
import SleepScreen from '../src/app/(onboarding)/sleep';
import PermissionsScreen from '../src/app/(onboarding)/permissions';
import { TimePartInput } from '../src/components/time-part-input';
const mockAdd=jest.fn(),mockBack=jest.fn(),mockPush=jest.fn(),mockReplace=jest.fn();
const mockOnboarded=jest.fn(),mockNotifications=jest.fn(),mockPermission=jest.fn();
const mockCheckPermission=jest.fn();
const mockState={addWater:mockAdd,setOnboarded:mockOnboarded,setNotificationsEnabled:mockNotifications,waterGoalMl:2000,userProfile:{age:24,gender:'male',weight:83,height:183,wakeUpTime:'07:00',bedTime:'23:00'},updateProfile:jest.fn(),setNotificationFrequency:jest.fn()};
jest.mock('../src/store/useAppStore',()=>({useAppStore:(selector:any)=>selector?selector(mockState):mockState,flushAppStore:jest.fn(async()=>{})}));
jest.mock('expo-router',()=>({useRouter:()=>({push:mockPush,replace:mockReplace,back:mockBack})}));
jest.mock('../src/i18n',()=>({useTranslation:()=>({t:(s:string)=>s})}));
jest.mock('../src/components/ui/glass-primary-button',()=>{const RN=jest.requireActual('react-native');return{GlassPrimaryButton:({label,...props}:any)=><RN.TouchableOpacity {...props} label={label}><RN.Text>{label}</RN.Text></RN.TouchableOpacity>};});
jest.mock('phosphor-react-native',()=>({Drop:jest.requireActual('react-native').View}));
jest.mock('../src/core/notifications/notificationManager',()=>({NotificationManager:{requestPermissions:()=>mockPermission(),checkPermissions:()=>mockCheckPermission()}}));
jest.mock('../src/components/ui/native-controls',()=>{
 const RN=jest.requireActual('react-native');return{
 NativeAction:({label,...props}:any)=><RN.Pressable {...props}><RN.Text>{label}</RN.Text></RN.Pressable>,
 NativeNumberField:({initialValue,onChange,...props}:any)=><RN.TextInput {...props} defaultValue={initialValue} onChangeText={onChange}/>};
});
const MockGoal=(props:any)=><>{props.children}</>;
const MockReminder=(props:any)=><>{props.children}</>;
jest.mock('../src/components/water-goal-editor',()=>({WaterGoalEditor:({onSaved,requireChoice}:any)=><MockGoal onSaved={onSaved} requireChoice={requireChoice}/> }));
jest.mock('../src/components/reminder-editor',()=>({ReminderEditor:({onSaved,onboarding}:any)=><MockReminder onSaved={onSaved} onboarding={onboarding}/> }));
function render(element:React.ReactElement){let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(element);});return tree!;}
const press=(tree:renderer.ReactTestRenderer,id:string)=>tree.root.findAll(n=>n.props.testID===id&&typeof n.props.onPress==='function')[0];
beforeEach(()=>{jest.clearAllMocks();mockState.waterGoalMl=2000;mockCheckPermission.mockResolvedValue(false);});
async function renderPermissions(){let tree!:renderer.ReactTestRenderer;await act(async()=>{tree=renderer.create(<PermissionsScreen/>);});return tree;}
it('does not render raw strings outside native Text elements',()=>{
 const tree=render(<WaterEntryForm onSaved={mockBack}/>);
 const check=(node:any)=>{if(!node||typeof node!=='object')return;if(Array.isArray(node)){node.forEach(check);return;}
   for(const child of node.children??[]){if(typeof child==='string')expect(node.type).toBe('Text');else check(child);}};
 check(tree.toJSON());act(()=>tree.unmount());
});
test.each([100,250,500])('quick add records only %s ml water and dismisses',async amount=>{
 const tree=render(<WaterEntryForm onSaved={mockBack}/>);await act(async()=>{await press(tree,'quick-water-'+amount).props.onPress();});
 expect(mockAdd).toHaveBeenCalledWith(amount);expect(mockBack).toHaveBeenCalledTimes(1);act(()=>tree.unmount());
});
it('rejects malformed custom amounts and accepts a valid amount',async()=>{
 const tree=render(<WaterEntryForm onSaved={mockBack}/>);const input=tree.root.findAll(n=>n.props.testID==='custom-water-input'&&typeof n.props.onChangeText==='function')[0];
 for(const invalid of ['','-10','0','5001','250oops']){act(()=>input.props.onChangeText(invalid));expect(press(tree,'custom-water-save').props.disabled).toBe(true);act(()=>press(tree,'custom-water-save').props.onPress());}
 expect(mockAdd).not.toHaveBeenCalled();act(()=>input.props.onChangeText('350'));await act(async()=>{await press(tree,'custom-water-save').props.onPress();});
 expect(mockAdd).toHaveBeenCalledWith(350);act(()=>tree.unmount());
});
it('restores physical profile before lifestyle, then sleep before the calculated summary',async()=>{
 const goal=render(<GoalScreen/>);
 const continueButton=(tree:renderer.ReactTestRenderer)=>tree.root.findAll(n=>n.props.label==='Devam Et'&&typeof n.props.onPress==='function')[0];
 expect(JSON.stringify(goal.toJSON())).toContain('Sizin hakkınızda');
 await act(async()=>{await continueButton(goal).props.onPress();});
 expect(mockState.updateProfile).toHaveBeenCalledWith({age:24,gender:'male',weight:83,height:183});
 expect(mockPush).toHaveBeenLastCalledWith('/(onboarding)/lifestyle');act(()=>goal.unmount());
 const sleep=render(<SleepScreen/>);await act(async()=>{await continueButton(sleep).props.onPress();});
 expect(mockPush).toHaveBeenLastCalledWith('/(onboarding)/generating');act(()=>sleep.unmount());
});
it('allows notification permission to be skipped without requesting it',async()=>{
 const tree=await renderPermissions();const skip=press(tree,'skip-notifications');
 act(()=>skip.props.onPress());expect(mockPermission).not.toHaveBeenCalled();expect(mockNotifications).toHaveBeenCalledWith(false);
 expect(mockOnboarded).toHaveBeenCalledWith(true);expect(mockReplace).toHaveBeenCalledWith('/(tabs)');act(()=>tree.unmount());
});
it('uses the same validated hour/minute fields throughout initial setup and saves padded times',async()=>{
 const tree=render(<SleepScreen/>);
 const fields=()=>tree.root.findAllByType(TimePartInput);
 expect(fields()).toHaveLength(4);
 act(()=>{fields()[0].props.onChangeValue('7');fields()[1].props.onChangeValue('5');});
 await act(async()=>{await tree.root.findAll(n=>n.props.label==='Devam Et'&&typeof n.props.onPress==='function')[0].props.onPress();});
 expect(mockState.updateProfile).toHaveBeenCalledWith({wakeUpTime:'07:05',bedTime:'23:00'});
 act(()=>tree.unmount());
});
it('completes onboarding when notification permission is denied',async()=>{
 mockPermission.mockResolvedValue(false);const tree=await renderPermissions();
 await act(async()=>{await press(tree,'enable-notifications').props.onPress();});
 expect(mockNotifications).toHaveBeenCalledWith(false);expect(mockReplace).toHaveBeenCalledWith('/(tabs)');act(()=>tree.unmount());
});
it('offers optional neutral reminders in target-free mode',async()=>{
 mockState.waterGoalMl=0;const tree=await renderPermissions();expect(JSON.stringify(tree.toJSON())).toContain('Bildirimleri Etkinleştir');act(()=>tree.unmount());
});
it('skips the permission screen when notifications are already authorized',async()=>{
 mockCheckPermission.mockResolvedValue(true);const tree=await renderPermissions();
 expect(mockPermission).not.toHaveBeenCalled();expect(mockNotifications).toHaveBeenCalledWith(true);
 expect(mockOnboarded).toHaveBeenCalledWith(true);expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
 expect(JSON.stringify(tree.toJSON())).not.toContain('Bildirimleri Etkinleştir');act(()=>tree.unmount());
});
