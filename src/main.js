import './style.css';

const startButton=document.getElementById('play-button');
const loading=document.getElementById('loading-screen');
window.addEventListener('load',()=>{loading.style.opacity='0';setTimeout(()=>{loading.classList.add('hidden');loading.style.display='none';},750);});
let gameLoaded=false;
let loadingGame=false;

startButton.addEventListener('click',async()=>{
  if(gameLoaded||loadingGame)return;
  loadingGame=true;
  startButton.disabled=true;
  loading.classList.remove('hidden');
  loading.style.display='flex';
  loading.style.opacity='1';
  try{
    await import('./game.js');
    gameLoaded=true;
    startButton.disabled=false;
    startButton.textContent='START SESSION  →';
    loading.style.opacity='0';
    setTimeout(()=>{loading.classList.add('hidden');loading.style.display='none';},750);
  }catch(error){
    loadingGame=false;
    startButton.disabled=false;
    startButton.textContent='RETRY LOADING';
    console.error('Unable to load the 3D game runtime',error);
  }
});

if('serviceWorker' in navigator && location.protocol==='https:'){
  navigator.serviceWorker.register('/sw.js').catch(()=>{});
}
