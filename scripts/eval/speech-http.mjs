export function createSpeechFetch({origin=process.env.CLINIC_EVAL_ORIGIN||'http://127.0.0.1:4180',cookie=process.env.CLINIC_EVAL_COOKIE,csrf=process.env.CLINIC_EVAL_CSRF,fetcher=fetch}={}){
 const base=new URL(origin);
 if(base.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(base.hostname)||base.username||base.password||base.pathname!=='/'||base.search||base.hash)throw Error('Evaluation requires a loopback HTTP origin.');
 if(!cookie||!csrf||/[\r\n]/u.test(cookie+csrf))throw Error('Set CLINIC_EVAL_COOKIE and CLINIC_EVAL_CSRF for an authorized local test session.');
 return (route,options={})=>{
  const url=new URL(route,base);
  if(url.origin!==base.origin||!url.pathname.startsWith('/speech-api/'))throw Error('Only the authenticated local speech proxy is allowed.');
  return fetcher(url.href,{...options,redirect:'error',headers:{...options.headers,Origin:base.origin,Cookie:cookie,'X-CSRF-Token':csrf}});
 };
}
