import {FINISH,gates,stationAtZ,a4LegacyLeafShift} from "./canyon-road";
export const fields=[
 {zone:'Wild Ridge ranch',side:-1,lo:a4LegacyLeafShift?stationAtZ(1136.7496212041958):gates[0].at-1320,hi:a4LegacyLeafShift?stationAtZ(1233.4804312837684):gates[0].at-1200,root:13,tip:1.4},
 {zone:'Wild Ridge cedar',side:1,lo:a4LegacyLeafShift?stationAtZ(5469.871400163908):gates[3].at-1360,hi:a4LegacyLeafShift?stationAtZ(5535.0503362031595):gates[3].at-1280,root:13.8,tip:1.2},
 ...((import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1') ? [
 {zone:'Wild Ridge cedar',side:-1,lo:stationAtZ(5590),hi:stationAtZ(5748),root:9,tip:-2.9},
 {zone:'Wild Ridge crest',side:-1,lo:FINISH-170,hi:FINISH+9,root:8,tip:-2.8},
 ] : []),
] as const;
