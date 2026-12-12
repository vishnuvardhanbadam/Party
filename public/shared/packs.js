// Validate both editor input and untrusted messages on the server.
(() => {
  'use strict';
  const specs={
    beans:{label:'Who would…?',example:'Who would put the office microwave on a performance plan?',rounds:5,seconds:35},
    room:{label:'Yes or no questions',example:'Have you ever taken a meeting from the drive-through?',rounds:5,seconds:35},
    bluff:{label:'Story topics',example:'Your strangest excuse for missing a meeting',rounds:1,seconds:75,clock:'Writing time'},
    office:{label:'Office questions',example:'Name something people hide before a video call.',rounds:'By format',seconds:'By format'},
    sketchy:{label:'Drawing prompts',example:'A raccoon in a job interview',rounds:'Auto',seconds:80,turns:true},
    antler:{label:'Words and phrases',example:'Reply all',rounds:'Auto',seconds:60,turns:true},
    mafia:{label:'Discussion prompts',example:'Who would have a key to the gift closet?',seconds:90,clock:'Discussion time'}
  };
  const types={feud:'Office Feud',likely:'Most likely',quiz:'Quiz',memo:'Memo'};
  const limit=200;
  function validate(id,value){
    const spec=specs[id], out={};
    if(!Object.hasOwn(specs,id) || !value || typeof value!=='object' || Array.isArray(value))throw Error('Invalid game settings.');
    const number=(k,min,max)=>{
      if(value[k]==null)return;
      if(!Number.isInteger(value[k]) || value[k]<min || value[k]>max)throw Error(`Choose ${k} from ${min} to ${max}.`);
      out[k]=value[k];
    };
    if(id==='mafia')number('grinches',1,3);
    else number('rounds',1,spec.turns?32:20);
    number('seconds',spec.turns||id==='mafia'?15:10,id==='mafia'?300:180);
    if(id==='antler' && value.mime===true)out.mime=true;
    const items=value.items??[];
    if(!Array.isArray(items)||items.length>limit)throw Error('Use a list of up to 200 prompts.');
    const seen=new Set();
    out.items=items.map((card,i)=>{
      const fail=reason=>{throw Error(`Row ${i+1} — ${reason}`);};
      const clean=(s,max)=>{
        if(typeof s!=='string'||!s.trim())fail('Fill in every field.');
        const text=s.trim().replace(/\s+/g,' ');
        if(text.length>max)fail(`Keep each field to ${max} characters or fewer.`);
        return text;
      };
      const prompt=clean(typeof card==='string'?card:card?.prompt,spec.turns?60:id==='mafia'?180:160);
      const key=prompt.toLowerCase();
      if(seen.has(key))fail('This prompt already appears above.');
      seen.add(key);
      if (id==='sketchy' && !/[\p{L}\p{N}]/u.test(prompt))fail('Include at least one letter or number.');
      if (id!=='office')return prompt;
      const type=typeof card==='string'?'feud':card.type;
      if (typeof type!=='string'||!Object.hasOwn(types,type))fail('Choose feud, likely, memo or quiz.');
      if (type==='memo'&&!prompt.includes('___'))fail('Use ___ for the blank in your memo.');
      if (type!=='quiz')return {type,prompt};
      if(!Array.isArray(card.options)||card.options.length!==4 || !Number.isInteger(card.correct)||card.correct<0||card.correct>3)
        fail('A quiz needs four answers and one correct choice.');
      const options=card.options.map(s=>clean(s,70));
      if(new Set(options.map(s=>s.toLowerCase())).size!==4)fail('Choose four different answers.');
      return {type,prompt,options,correct:card.correct};
    });
    out.mix=!!out.items.length && value.mix===true;
    if(new TextEncoder().encode(JSON.stringify(out)).length>96000)throw Error('This pack is too large. Split it into smaller sets.');
    return out;
  }

  function csv(text){
    const rows=[];
    let field='',row=[],quoted=false;
    for(let i=0;i<=text.length;i++){
      const c=text[i]??'\n';
      if(quoted){
        if(c!=='"')field+=c;
        else if(text[i+1]==='"'){field+='"';i++;}
        else quoted=false;
      }else if(c==='"'&&!field)quoted=true;
      else if(c===','||c==='\n'){
        row.push(field.trim());field='';
        if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[];}
      }else field+=c;
    }
    if(quoted)throw Error('Close the last quoted CSV field.');
    return rows;
  }
  function parse(id,raw,format){
    const text=raw.replace(/\r\n?/g,'\n').trim();
    if(!text)throw Error('Add at least one prompt.');
    let items;
    if(format==='json'){
      let parsed;
      try {parsed=JSON.parse(text);}catch{throw Error('Check the JSON format. Download a sample to start.');}
      if(parsed?.game && parsed.game!==id)throw Error('That pack belongs to a different game.');
      items=Array.isArray(parsed)?parsed:parsed?.items;
    }else if(format==='csv'){
      const rows=csv(text);
      if(/^(type|prompt|question|word)$/i.test(rows[0]?.[0]))rows.shift();
      items=rows.map((r,i)=>{
        if(r.length===1)return r[0];
        if(id!=='office'||r.length>7)throw Error(`Row ${i+1} — wrap text containing commas in double quotes.`);
        const [type,prompt,a,b,c,d,answer]=r;
        return {type:type.toLowerCase(),prompt,options:[a,b,c,d],correct:['A','B','C','D'].indexOf(answer?.toUpperCase())};
      });
    }else items=text.split('\n').filter(s=>s.trim());
    if(!Array.isArray(items)||!items.length)throw Error('No questions found. Check the sample format.');
    return validate(id,{items}).items;
  }
  const api={validate,parse,specs,types,limit};
  if(typeof module!=='undefined')module.exports=api;
  else JJ.packs=api;
})();
