export const EMPTY_OVERVIEW={
 result:{valid:[],issues:[],duplicates:[]},
 identityWarnings:[],
 periodAgg:{table:[],completed:[],ordered:[],qty:0,gross:0,net:0,missing:0,patients:0,visits:0,late:0},
 stats:{table:[],completed:[],ordered:[],qty:0,gross:0,net:0,missing:0,patients:0,visits:0,late:0,revenueScope:'ORDERING_VU',scopeLabel:'Khoa Một chỉ định · bao gồm khoa khác thực hiện',classification:{included:0,excluded:0,pending:0}},
 deptOverview:null,
 liveRevenue:{knownRevenue:0,missingRecords:0,lines:[],totals:[]},
 overviewAgg:{table:[],completed:[],ordered:[],qty:0,gross:0,net:0,missing:0,patients:0,visits:0,late:0},
 allLiveRevenue:{knownRevenue:0,missingRecords:0,lines:[],totals:[]},
 overviewPerfSummary:{all:{qty:0,gross:0,net:0,records:0},vu:{qty:0,gross:0,net:0,records:0},other:{qty:0,gross:0,net:0,records:0}},
 perfSummaries:null,
 financeRoutes:[],
 calculationStatus:null,
 scopedValidOrderIds:[]
};

export function selectOverview(response,key){
 return response?.key===key?response.value:EMPTY_OVERVIEW;
}
