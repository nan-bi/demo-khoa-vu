import path from 'node:path';
import {existsSync} from 'node:fs';
import {LEGACY_IDENTIFIERS,runtimeEnvironment} from '../shared/config/legacyCompatibility.mjs';

export function backendDatabasePath(root,environment=process.env){
 const configured=runtimeEnvironment('DB',environment);
 if(configured)return configured;
 const current=path.join(root,'backend/data/clinic.sqlite');
 const legacy=path.join(root,'backend/data',LEGACY_IDENTIFIERS.databaseFile);
 return !existsSync(current)&&existsSync(legacy)?legacy:current;
}
