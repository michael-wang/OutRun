// Kept free of geometry and renderer imports for the stage and pause menus.
export const finish=12000;
export const sections=[
 [0,'果園集貨棚'],[2200,'層岩下切'],[4200,'谷底溯溪'],[5000,'杉林三折'],[8400,'風口吊橋'],[9600,'向陽茶園'],
] as const;
export const starts=[
 [0,'果園集貨棚'],[1040,'果園急右・明隧道'],[1940,'岩壁下切'],[3290,'出岩壁・俯瞰溪床'],[3810,'舊橋頭・溯溪'],[5180,'杉林三折'],
 [7900,'杉林出口・遠眺全橋'],[8150,'風口吊橋'],[9200,'向陽茶園'],[10630,'茶廠最後兩彎'],
] as const;

// Flags sit on land, outside the playable rim. In particular the entire creek
// and the suspension span each fit inside one uninterrupted timing sector.
export const raceGates=[
 {at:2200,seconds:42},{at:3900,seconds:31},{at:5470,seconds:31},
 {at:7290,seconds:33},{at:9540,seconds:37},{at:finish,seconds:45},
] as const;
