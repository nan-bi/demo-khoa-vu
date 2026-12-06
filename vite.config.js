import {defineConfig} from 'vite';
export default defineConfig({build:{rollupOptions:{input:{main:'index.html',speech:'speech.html',speechTraining:'speech-training.html'},onwarn(warning,warn){if(warning.code==='MODULE_LEVEL_DIRECTIVE')return;warn(warning)},output:{manualChunks(id){if(id.includes('node_modules'))return 'vendor';}}}}});
