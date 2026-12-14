import {preparePlayerCarPresentation as hero} from './fit.js'
import {preparePlayerCarPresentation as original} from '../../player-car-presentation'
export async function preparePlayerCarPresentation(car,signal,road,look){
 try{await hero(car,signal,road,look)}
 catch(error){
  if(signal.aborted)return
  console.warn('4F unavailable, returning to original presentation',error)
  await original(car,signal)
  if(signal.aborted)return
  const message=document.createElement('output')
  message.id='hero-fallback';message.setAttribute('role','status')
  message.textContent='海燕 62 載入失敗，本次沿用原車。重新整理可再試。'
  document.getElementById('build').after(message)
  signal.addEventListener('abort',()=>message.remove(),{once:true})
 }
}
export function badge(){return document.documentElement.dataset.playerCar==='Swallow62-4F-R1'?'海燕 62 ・ 4F-R1 ・ D12':'D12 ・ 原車備援'}
