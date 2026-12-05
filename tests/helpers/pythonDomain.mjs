import {runtimeEnvironment} from '../../shared/config/legacyCompatibility.mjs';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runPythonData} from '../../backend/python-data.mjs';
import CALCULATION_MEMORY_SPEC from '../../shared/data/serviceCalculationMemory.json' with {type: 'json'};
import PENDING_RULES from '../../shared/data/pendingRules.json' with {type: 'json'};

export {CALCULATION_MEMORY_SPEC, PENDING_RULES};
export {DEFAULT_SERVICE_KINDS, SERVICE_KINDS, BILLING_TYPES, validateRates} from '../../shared/domain/calculationPayload.mjs';
export {ROUTES, ROUTE_NAMES, CONFIDENCE_THRESHOLD, AI_VERSION} from '../../shared/domain/departmentConstants.mjs';

const engineScript=fileURLToPath(new URL('../../backend/python/data_engine.py',import.meta.url));
const bundledPy=fileURLToPath(new URL('../../.speech-venv/Scripts/python.exe',import.meta.url));
const pythonBin=()=>runtimeEnvironment('PYTHON')||(existsSync(bundledPy)?bundledPy:'python');

export function runPythonSync(action,payload){
 const res=spawnSync(pythonBin(),['-I',engineScript],{input:JSON.stringify({action,payload}),encoding:'utf8',maxBuffer:256*1024*1024});
 if(res.status!==0)throw Error(res.stderr||'Python subprocess failed');
 const parsed=JSON.parse(res.stdout);
 if(!parsed.ok)throw Object.assign(Error(parsed.error||'Python error'),{status:parsed.status});
 return parsed.value;
}

export const pyValidate=(rows,catalog,opts={})=>runPythonSync('validate',{rows,catalog,...opts});
export const pyAggregate=(rows,catalog,from='2026-10-19',toExclusive='2026-10-26')=>runPythonSync('aggregate',{rows,catalog,from,toExclusive});
export const pyBreastAggregate=(rows,catalog,from,toExclusive,config={})=>runPythonSync('breast-aggregate',{rows,catalog,from,toExclusive,config});
export const pyDepartmentRevenue=(rows,config={})=>runPythonSync('department-revenue',{rows,config});
export const pyAllRevenueSnapshot=(rows,config={})=>runPythonSync('all-revenue-snapshot',{rows,config});
export const pyServiceCalculation=(rows,config={},department='VU')=>runPythonSync('calculation',{rows,config,department});
export const pyServiceRevenueSnapshot=(rows,config={},department='ORDERING_VU')=>runPythonSync('snapshot',{rows,config,department});
export const pyRevenueCalculation=(rows,config={})=>runPythonSync('revenue',{rows,config});
export const pySelectRevenueRows=(rows,config={},department='VU')=>runPythonSync('select-rows',{rows,config,department});
export const pyRevenueScope=(rows,config={})=>runPythonSync('scope',{rows,config});
export const pyFinanceRoutes=(rows,config={})=>runPythonSync('finance-routes',{rows,config});
export const pyBuildKnownServiceMemory=(state={},catalog=[])=>runPythonSync('price-memory',{state,catalog});
export const pyCalculationStatus=(state,checked,stats)=>runPythonSync('calculation-status',{state,checked,stats});
export const pyIdentityReview=rows=>runPythonSync('identity-review',{rows});
export const pyIdentityProfile=row=>runPythonSync('identity-profile',{row});
export const pyPatientGroupKey=row=>runPythonSync('patient-group-key',{row});
export const pyNormalizeDate=value=>runPythonSync('normalize-date',{value});
export const pyValidateLearning=examples=>runPythonSync('validate-learning',{examples});
export const pyTrainRevenueModel=(examples=[])=>runPythonSync('train-model',{examples});
export const pyPredictRevenue=(row,modelOrExamples=[])=>runPythonSync('predict-revenue',{row,examples:Array.isArray(modelOrExamples)?modelOrExamples:Object.values(modelOrExamples?.examples||{})});
export function pySaveCalculationConfig(state,config,actor,reason){
 if(actor!=='Nhập / đối soát'||state.report)throw Error('Chỉ được sửa quy tắc khi có quyền nhập và nguồn chưa chốt.');
 if(typeof reason!=='string'||reason.trim().length<8)throw Error('Ghi lý do ít nhất 8 ký tự.');
 runPythonSync('config',{config});
 state.calculationHistory??=[];
 state.calculationHistory.unshift({time:new Date().toISOString(),actor,reason:reason.trim(),before:state.serviceCalculation||null,after:structuredClone(config)});
 state.serviceCalculation=structuredClone(config);
 return state;
}
export {runPythonData};
