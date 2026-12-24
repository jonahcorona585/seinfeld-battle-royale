import './style.css';

const loading=document.getElementById('loading-screen');

window.addEventListener('load',async()=>{
  try{
    // Start the 3D city behind the title screen so the first view is the actual game world.
    await import('./game.js');
    loading.style.opacity='0';
    setTimeout(()=>{loading.classList.add('hidden');loading.style.display='none';},750);
  }catch(error){
    window.__NY_LOAD_ERROR__=error?.stack||String(error);
    loading.querySelector('.loading-title').textContent='CITY LOAD FAILED';
    loading.querySelector('.loading-sub').textContent='RUNTIME ERROR — SEE DIAGNOSTICS';
    loading.style.opacity='0';
    setTimeout(()=>{loading.classList.add('hidden');loading.style.display='none';},750);
    console.error('Unable to load the 3D game runtime',error);
  }
});

if('serviceWorker' in navigator && location.protocol==='https:'){
  navigator.serviceWorker.register('/sw.js').catch(()=>{});
}
