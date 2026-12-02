import {runPythonData} from '../../backend/python-data.mjs';
import {setPythonTaskRunner} from '../../src/features/backend/pythonClient.mjs';
setPythonTaskRunner(async(action,payload)=>(await runPythonData(action,payload)).value);
