import test from 'node:test';
import assert from 'node:assert/strict';
import { standingsFacts } from '../lib/standings-facts.mjs';
test('Week 12 conservative playoff bounds',()=>{const rows=standingsFacts({week:12,teams:[11,10,8,8,7,7,5,4,4,4,3,1].map((wins,id)=>({id,wins,ties:0,name:String(id)}))});assert.equal(rows[0].byeClinched,true);assert.equal(rows[1].byeClinched,false);assert.equal(rows[6].eliminated,false);assert.equal(rows.filter(t=>t.eliminated).length,5);});
