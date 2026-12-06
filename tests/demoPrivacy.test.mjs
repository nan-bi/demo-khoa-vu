import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {DEFAULT_OPS,computeStandardGiaoBan} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {LEGACY_IDENTIFIERS} from '../shared/config/legacyCompatibility.mjs';
import {DEPARTMENT_NAMES} from '../shared/domain/departmentConstants.mjs';

test('default report staff use distinct numbered aliases',()=>{
 assert.deepEqual(Object.keys(DEFAULT_OPS.workDays),['Một','Hai','Ba','Bốn','Năm','Chuyên khoa khác']);
 assert.equal(DEFAULT_OPS.dutyRows[0].doctor,'BS Ba');
 assert.equal(DEFAULT_OPS.trainingRows[0].speaker,'BS Bảy');
 assert.equal(new Set(Object.keys(DEFAULT_OPS.workDays)).size,6);
});

test('default schedules and revenue sites contain only generic locations',()=>{
 assert.deepEqual(DEFAULT_OPS.weeklySchedule.map(r=>r.location),['Khu vực Một','Khu vực Hai','Khu vực Ba','Khu vực Bốn']);
 const result=computeStandardGiaoBan({rows:[{ordering_dept:'KSKTQ',performing_room:'Khu vực Một',completed_gross_vnd:100}]});
 assert.equal(result.ksktqSites['Khu vực Một'],100);
 assert.doesNotMatch(JSON.stringify(DEFAULT_OPS),/(?:tầng\s*\d|P\.\d{3,}|phòng khám quốc tế)/i);
});

test('public glossary uses a generic project title',async()=>{
 const glossary=await readFile(new URL('../GLOSSARY.md',import.meta.url),'utf8');
 assert.equal(glossary.split(/\r?\n/)[0],'# Thuật ngữ dự án mẫu');
});

test('versioned text and pending additions use a neutral organization outside the legacy compatibility adapter',async()=>{
 const root=new URL('../',import.meta.url);
 const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
 const brand=LEGACY_IDENTIFIERS.environmentPrefix.slice(0,-1).toLowerCase();
 const allowed=new Set(['shared/config/legacyCompatibility.mjs']);
 for(const file of files){
  if(allowed.has(file)||!/[.](?:md|mjs|js|jsx|py|json|csv|tsv|html|css|txt|srt)$/.test(file))continue;
  let text;try{text=await readFile(new URL(file,root),'utf8');}catch(error){if(error.code==='ENOENT')continue;throw error;}
  assert.equal(text.toLowerCase().includes(brand),false,`Organization identifier found in ${file}`);
 }
});

test('department display labels remain generic and distinguish every department code',()=>{
 assert.ok(Object.values(DEPARTMENT_NAMES).every(name=>/^Khoa /u.test(name)));
 assert.equal(new Set(Object.values(DEPARTMENT_NAMES)).size,Object.keys(DEPARTMENT_NAMES).length);
});

test('dashboard retains the approved Khoa Vu display name without changing staff aliases',async()=>{
 const main=await readFile(new URL('../src/main.jsx',import.meta.url),'utf8');
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(main.includes('Dashboard Khoa Vú'));
 assert.ok(main.includes('Điều hướng Khoa Vú'));
 assert.ok(main.includes('Khoa Vú · Dashboard báo cáo giao ban'));
 assert.equal(main.includes('Khoa Một'),false);
 assert.match(html,/<title>[^<]*Khoa Vú[^<]*<\/title>/u);
 assert.equal(DEFAULT_OPS.dutyRows[0].doctor,'BS Ba');
});
