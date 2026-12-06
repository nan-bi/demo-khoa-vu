import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {runtimeEnvironment} from '../../shared/config/legacyCompatibility.mjs';

const python=runtimeEnvironment('PYTHON')||(existsSync('.speech-venv/Scripts/python.exe')?'.speech-venv/Scripts/python.exe':existsSync('.speech-venv/bin/python')?'.speech-venv/bin/python':'python');
process.exit(spawnSync(python,['-m','unittest','discover','-s','tests','-p','test_*.py','-v'],{stdio:'inherit'}).status??1);
