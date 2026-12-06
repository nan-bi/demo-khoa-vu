export function leaveBlocked({audio=false,draft=false,saving=false,review=false,switching=false}={}){return !!(audio||draft||saving||review||switching);}

export async function openSpeechResults({canLeave,refresh,show}){
 if(!await canLeave())return false;
 await refresh();
 if(!await canLeave())return false;
 show();return true;
}
