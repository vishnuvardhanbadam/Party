'use strict';

// Stable IDs let a returning player keep their seat when the artwork changes.
const animals = ['reindeer','penguin','polarbear','fox','owl','bunny','cat','corgi','hedgehog','redpanda'];
const crew = ['captain','swordsman','navigator','sniper','chef','doctor','redracer','towtruck','bluesports','vintage','forklift','monstertruck'];
const labels = ['Captain Leo','First Mate','Navigator','Lookout','Galley Chef','Ship Doctor','Antler Racer','Snow Plow','Blue Comet','Evergreen','Gift Lift','Monster Truck'];
module.exports = function portraits(base) {
  const roster = base.filter(a => a.id !== 'monstertruck');
  roster.push({id:'monstertruck',tab:'racers',color:'#975aff'});
  return roster.map(a => {
    const winter = animals.indexOf(a.id), other = crew.indexOf(a.id);
    if (winter < 0 && other < 0) return a;
    if (winter >= 0) return {...a,file:'/assets/avatars/winter.webp',tile:[winter,5,2]};
    return {...a,name:labels[other],file:'/assets/avatars/crew.webp',tile:[other,4,3]};
  });
};
