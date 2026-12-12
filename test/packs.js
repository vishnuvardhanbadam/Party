'use strict';
const assert=require('node:assert/strict');
const {parse,validate,specs}=require('../public/shared/packs');
for(const id of Object.keys(specs)){
  const items=require('../games/'+id).templates;
  assert.deepEqual(validate(id,{items}).items,items);
  assert.deepEqual(parse(id,JSON.stringify({game:id,items}),'json'),items);
}
assert.deepEqual(parse('beans','  Hello\r\n\r\nWorld','txt'),['Hello','World']);
assert.deepEqual(parse('office','Which pizza topping?','txt'),[{type:'feud',prompt:'Which pizza topping?'}]);
const cards=parse('office','type,prompt,A,B,C,D,correct\r\nquiz,"Best snack, really?",Apple,"Lemon ""pie""",Orange,Nuts,B\nlikely,Who is late?','csv');
assert.equal(cards[0].options[1],'Lemon "pie"');
assert.equal(cards[0].correct,1);
assert.equal(cards[1].type,'likely');
assert.throws(()=>parse('office','quiz,Test,a,b,c,d,E','csv'),/Row 1/);
assert.throws(()=>parse('room','one\n ONE','txt'),/Row 2/);
assert.throws(()=>validate('beans',{rounds:-1}));
assert.throws(()=>validate('mafia',{grinches:4}));
assert.throws(()=>validate('office',{items:[{type:'memo',prompt:'Missing a blank'}]}));
assert.throws(()=>validate('antler',{items:Array(201).fill('X')}));
assert.throws(()=>parse('sketchy','{"game":"beans","items":["Test"]}','json'));
assert.throws(()=>parse('bluff','prompt\n"unfinished','csv'));
console.log('Pack templates, imports, exports, quiz answers, limits and invalid rows passed.');
