// The server and the two screens share the same scene keys and shortcuts.
(() => {
  const scenes = [
    { id:'arrivals', name:'Arrivals', art:'welcome', color:'#ffda8a', base:'#020e2f', caption:'Welcome to the party' },
    { id:'gifts', name:'White Elephant', art:'white-elephant', color:'#ffda8a', base:'#03150f', caption:'White Elephant', display:true },
    { id:'music', name:'Music', art:'dancefloor', color:'#ffabfc', base:'#100421', caption:'Dance floor', display:true },
    { id:'drinks', name:'Drinks', art:'lounge', color:'#ffc08c', base:'#24070b', caption:'Cheers!', display:true },
    { id:'games', name:'Games', art:'gameshow', color:'#83e3ff', base:'#050a23', caption:'Game time' },
    { id:'winter', name:'Winter Night', art:'christmas-night', color:'#ffdfa9', base:'#02112e', caption:'Winter Night' },
  ];
  if (typeof module !== 'undefined') { module.exports = scenes; return; }

  JJ.scenes = scenes;
  JJ.sceneFor = id => scenes.find(scene => scene.id === id) || scenes[0];
  const layer = document.querySelector('.winter-scene');
  let last = '';
  JJ.showScene = (id, mode) => {
    const scene = JJ.sceneFor(['picking','game','scores'].includes(mode) ? 'games' : id);
    if (last === scene.id) return;
    last = scene.id;
    document.body.dataset.scene = scene.id;
    document.body.style.setProperty('--scene-color',scene.color);
    document.body.style.setProperty('--scene-base',scene.base);
    layer.style.setProperty('--panorama','url("/assets/'+scene.art+'.webp")');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && layer.animate)
      layer.animate([{filter:'brightness(.35)'},{filter:'brightness(1)'}],{duration:550,easing:'ease-out'});
  };
})();
