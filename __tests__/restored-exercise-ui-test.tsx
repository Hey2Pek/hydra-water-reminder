import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { ExerciseEntryForm } from '../src/components/exercise-entry-form';
import { flushAppStore } from '../src/store/useAppStore';
import { entryStyles } from '../src/components/entry-styles';
const mockAdd = jest.fn();
const mockState = { addExercise: mockAdd, baseGoal:2700,todayExerciseLogs:[],userProfile: { age:24,weight:83,height:183,sweatLevel:'moderate',wakeUpTime:'07:00',bedTime:'23:00' }, locationMode:'off' };
jest.mock('../src/store/useAppStore',()=>({useAppStore:()=>mockState,flushAppStore:jest.fn(async()=>{})}));
jest.mock('../src/i18n',()=>({useTranslation:()=>({t:(s:string)=>s}),getLocale:()=> 'tr-TR'}));
jest.mock('../src/components/exercise-goal-option',()=>({ExerciseGoalOption:jest.requireActual('react-native').View}));
beforeEach(()=>jest.clearAllMocks());
it('centers the exercise grid without changing card text alignment',()=>{
 expect(entryStyles.exerciseGrid.justifyContent).toBe('center');
 expect(entryStyles.exerciseGrid.flexWrap).toBe('wrap');
 expect(entryStyles.exerciseCard.alignItems).toBe('center');
 expect(entryStyles.exerciseCardName.textAlign).toBe('center');
});
it('uses the original exercise grid and duration chips and calculates distance-based pace',async()=>{
 let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(<ExerciseEntryForm onSaved={jest.fn()}/>);});
 const press=(id:string)=>tree!.root.findAll(n=>n.props.testID===id&&typeof n.props.onPress==='function')[0];
 expect(press('exercise-type-running')).toBeTruthy();
 expect(press('exercise-type-walking')).toBeTruthy();
 const assertTextContainers=(node:any)=>{
   if(!node || typeof node!=='object')return;
   if(Array.isArray(node)){node.forEach(assertTextContainers);return;}
   for(const child of node.children??[]){if(typeof child==='string')expect(node.type).toBe('Text');else assertTextContainers(child);}
 };
 assertTextContainers(tree!.toJSON());
 act(()=>press('exercise-type-running').props.onPress());
 act(()=>press('exercise-duration-30').props.onPress());
 const input=tree!.root.findAll(n=>n.props.testID==='exercise-distance'&&typeof n.props.onChangeText==='function')[0];
 act(()=>input.props.onChangeText('4'));
 expect(JSON.stringify(tree!.toJSON())).toContain('8,0');
 await act(async()=>{await press('exercise-save').props.onPress();});
 expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({exerciseId:'running',durationMinutes:30,distance:4,averageSpeedKmh:8,waterCompensation:0}));
 expect(JSON.stringify(tree!.toJSON())).not.toContain('Picker');
 act(()=>tree!.unmount());
});
it('retries a failed save without inserting the workout or goal increment twice',async()=>{
 const done=jest.fn();jest.mocked(flushAppStore).mockRejectedValueOnce(Error('Full')).mockResolvedValueOnce();
 let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(<ExerciseEntryForm onSaved={done}/>);});
 const press=(id:string)=>tree!.root.findAll(n=>n.props.testID===id&&typeof n.props.onPress==='function')[0];
 act(()=>press('exercise-type-running').props.onPress());
 const option=tree!.root.findAll(n=>typeof n.props.onValueChange==='function')[0];
 act(()=>option.props.onValueChange(true));
 await act(async()=>{await press('exercise-save').props.onPress();});
 expect(mockAdd).toHaveBeenCalledTimes(1);expect(done).not.toHaveBeenCalled();
 expect(tree!.root.findAll(n=>typeof n.props.onValueChange==='function')[0].props.disabled).toBe(true);
 await act(async()=>{await press('exercise-save').props.onPress();});
 expect(mockAdd).toHaveBeenCalledTimes(1);expect(done).toHaveBeenCalledTimes(1);
 act(()=>tree!.unmount());
});
it('requires explicit consent and resets consent when exercise inputs change', async()=>{
 let tree:renderer.ReactTestRenderer;act(()=>{tree=renderer.create(<ExerciseEntryForm onSaved={jest.fn()}/>);});
 const press=(id:string)=>tree!.root.findAll(n=>n.props.testID===id&&typeof n.props.onPress==='function')[0];
 const option=()=>tree!.root.findAll(n=>typeof n.props.onValueChange==='function')[0];
 act(()=>press('exercise-type-running').props.onPress());
 expect(option().props.value).toBe(false);
 act(()=>option().props.onValueChange(true));
 act(()=>press('exercise-duration-60').props.onPress());
 expect(option().props.value).toBe(false);
 act(()=>option().props.onValueChange(true));
 await act(async()=>{await press('exercise-save').props.onPress();});
 expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({waterGoalAdditionMl:350,waterCompensation:0}));
 act(()=>tree!.unmount());
});
