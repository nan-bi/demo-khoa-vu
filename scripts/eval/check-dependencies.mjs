import {existsSync,readdirSync,readFileSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../../',import.meta.url)));

function walk(dir){
 const out=[];
 if(!existsSync(dir))return out;
 for(const entry of readdirSync(dir)){
  const full=path.join(dir,entry);
  if(statSync(full).isDirectory())out.push(...walk(full));
  else if(/\.(js|jsx|mjs|py)$/.test(entry))out.push(full);
 }
 return out;
}

const IMPORT_RE=/(?:from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"])/g;

export function checkDependencyBoundaries(repoRoot=root){
 const violations=[];
 const backendDir=path.join(repoRoot,'backend');
 const srcDir=path.join(repoRoot,'src');
 const sharedDir=path.join(repoRoot,'shared');
 const intelligenceDir=path.join(srcDir,'features','intelligence');

 if(existsSync(intelligenceDir)){
  violations.push('src/features/intelligence still exists');
 }

 for(const file of walk(backendDir)){
  const rel=path.relative(repoRoot,file).replaceAll('\\','/');
  const text=readFileSync(file,'utf8');
  if(file.endsWith('.py')){
   if(/['"]src['"]|[\\/]src[\\/]/.test(text)){
    violations.push(`${rel}: Python backend references src/`);
   }
   continue;
  }
  for(const match of text.matchAll(IMPORT_RE)){
   const spec=match[1]||match[2]||match[3];
   if(!spec||!spec.startsWith('.'))continue;
   const target=path.resolve(path.dirname(file),spec);
   if(target.startsWith(srcDir+path.sep)||target===srcDir){
    violations.push(`${rel} -> ${spec} (backend -> src forbidden)`);
   }
  }
 }

 for(const file of walk(srcDir)){
  const rel=path.relative(repoRoot,file).replaceAll('\\','/');
  const text=readFileSync(file,'utf8');
  if(/\b(?:SpeechRecognition|webkitSpeechRecognition|speechSynthesis|SpeechSynthesisUtterance)\b/u.test(text)){
   violations.push(`${rel}: remote browser speech APIs are forbidden`);
  }
  if(text.includes('python-data.mjs')||text.includes('python-revenue.mjs')){
   violations.push(`${rel}: references backend Python bridge directly`);
  }
  for(const match of text.matchAll(IMPORT_RE)){
   const spec=match[1]||match[2]||match[3];
   if(!spec)continue;
   if(['xlsx','pptxgenjs','jszip'].includes(spec)||spec.startsWith('xlsx/')||spec.startsWith('pptxgenjs/')||spec.startsWith('jszip/')){
    violations.push(`${rel} -> ${spec} (client-side spreadsheet/presentation library forbidden in src/)`);
    continue;
   }
   if(!spec.startsWith('.'))continue;
   const target=path.resolve(path.dirname(file),spec);
   if(target.startsWith(backendDir+path.sep)||target===backendDir){
    violations.push(`${rel} -> ${spec} (src -> backend forbidden)`);
   }
  }
 }

 for(const file of walk(sharedDir)){
  const rel=path.relative(repoRoot,file).replaceAll('\\','/');
  const text=readFileSync(file,'utf8');
  for(const match of text.matchAll(IMPORT_RE)){
   const spec=match[1]||match[2]||match[3];
   if(!spec||!spec.startsWith('.'))continue;
   const target=path.resolve(path.dirname(file),spec);
   if(target.startsWith(srcDir+path.sep)||target===srcDir||target.startsWith(backendDir+path.sep)||target===backendDir){
    violations.push(`${rel} -> ${spec} (shared -> src/backend forbidden)`);
   }
  }
 }

 return {ok:violations.length===0,violations};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=checkDependencyBoundaries();
 console.log(JSON.stringify(report,null,2));
 if(!report.ok)process.exitCode=1;
}
