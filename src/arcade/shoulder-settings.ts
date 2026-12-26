type Control=[string,number,number,number,number,string,string?];
const drag=(label:string,value:number):Control=>[label+'阻力',value,0,150,1,'%','相對舊黃土，越高掉速越快'];
const amount=(label:string,value=100,min=0):Control=>[label,value,min,200,1,'%'];
const lifetime=(label:string,value:number):Control=>[label,value,.1,3,.05,'秒'];
export const physics={
 soil:drag('黃土',65),grass:drag('草地',58),gravel:drag('碎石',74),mud:drag('泥地',84),sand:drag('沙地',77),
 steer:['路肩轉向',90,30,100,1,'%','整車駛出時的轉向力度'],
 inward:['回路轉向',100,50,100,1,'%','主動朝柏油轉動才提高'],
 onset:['開始懲罰',.12,0,1.5,.01,'m','外輪越過柏油邊緣的距離'],
 full:['完整懲罰',1.9,.5,4,.05,'m','全輪離開後達到完整阻力'],
 recovery:['抓地恢復',.18,0,1.5,.01,'秒','越長，回路時轉向恢復越緩']
} satisfies Record<string,Control>;
export const visual={
 dust:amount('揚塵量'),size:amount('揚塵尺寸',100,30),alpha:['揚塵不透明度',55,0,100,1,'%'],
 life:lifetime('揚塵消散',.85),stones:amount('砂石量'),height:amount('砂石高度'),
 blades:amount('草屑量'),length:amount('草屑尺寸',100,30),lift:amount('草屑高度'),fall:lifetime('草屑消散',.75),
 splash:amount('泥水強度')
} satisfies Record<string,Control>;
export const soundKeys=['soil','grass','hay','gravel','mud','sand','leaf'] as const;
export type SoundKey=typeof soundKeys[number];
export const audio={
 master:amount('路肩總音量',80),soilVol:amount('黃土'),grassVol:amount('青草'),hayVol:amount('乾草'),
 gravelVol:amount('碎石'),mudVol:amount('濕泥'),sandVol:amount('淺沙'),leafVol:amount('落葉')
};
export const controls={...physics,...visual,...audio};
export type Key=keyof typeof controls;
export const keys=Object.keys(controls) as Key[];
export type Setup=Record<Key,number>&{legacy:boolean;mute:SoundKey[]};
export function preset(legacy=false):Setup{
 const p=Object.fromEntries(keys.map(k=>[k,controls[k][1]])) as Record<Key,number>;
 if(legacy)Object.assign(p,{soil:100,grass:100,gravel:100,mud:100,sand:100,steer:70.36,inward:70.36,
  onset:0,full:1.68,recovery:0,master:100,stones:0,blades:0,splash:0});
 return {...p,legacy,mute:[]};
}
