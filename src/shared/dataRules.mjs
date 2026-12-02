export {numeric,integer,scaledQuantity,safeNumber,grossAmount,sumMoney,sumQuantity} from '../../shared/domain/calculationPayload.mjs';
export function isDateOnly(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;
}
export function isTimestamp(value){
 if(typeof value!=='string')return false;
 if(isDateOnly(value))return true;
 const m=value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/);
 return !!m&&isDateOnly(m[1])&&+m[2]<24&&+m[3]<60&&+(m[4]||0)<60&&Number.isFinite(Date.parse(value))&&(/Z$/.test(value)||(+m[5].slice(1,3)<=14&&+m[5].slice(4)<60&&(+m[5].slice(1,3)!==14||+m[5].slice(4)===0)));
}
export function businessDate(value){
 if(!isTimestamp(value))return null;if(isDateOnly(value))return value;
 return new Date(Date.parse(value)+7*3600000).toISOString().slice(0,10);
}
export const identifier=v=>typeof v==='string'&&v.length>0&&v.length<=160&&v===v.trim();
