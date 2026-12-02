import {defineConfig} from 'vite';
import {speechOfflinePlugin} from './scripts/runtime/speechOffline.mjs';
export default defineConfig({plugins:[speechOfflinePlugin()],build:{rollupOptions:{input:{main:'index.html',speech:'speech.html',speechTraining:'speech-training.html'},onwarn(warning,warn){if(warning.code==='MODULE_LEVEL_DIRECTIVE')return;warn(warning)},output:{manualChunks(id){if(id.includes('node_modules'))return 'vendor';}}}}});
