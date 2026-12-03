import React,{forwardRef} from 'react';
import SpeechApp from './SpeechApp.jsx';

// Mount Vu Voice natively inside the unified Dashboard on 127.0.0.1:4180 (zero separate 4173 server or iframe).
export default forwardRef(function SpeechDashboard(_,ref){
 return <SpeechApp embedded ref={ref}/>;
});
