export function safeExcelCell(val){
 if(val==null)return '';
 if(typeof val==='number')return Number.isFinite(val)?val:0;
 const s=String(val).slice(0,2000);
 return /^[=+\-@\t\r]/.test(s)?`'${s}`:s;
}

export function safeFileSlug(label){
 return String(label||'ky_bao_cao').replace(/[^0-9a-zA-Z]+/g,'_').replace(/^_+|_+$/g,'').slice(0,80)||'ky_bao_cao';
}
