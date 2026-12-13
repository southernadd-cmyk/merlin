import test from "node:test";
import assert from "node:assert/strict";
import {libraryPages} from "../spell-library.mjs";
test("Magic Wood library explains ownership, random timing and reward capacity",()=>{
 const text=libraryPages("Magic Wood").join(" ");
 assert.match(text,/Any wizard/);assert.match(text,/at random/);assert.match(text,/random spell/);assert.match(text,/spellbook has room/);
});
test("Shadow Wood library explains stationary adjacent attacks",()=>{
 const text=libraryPages("Shadow Wood").join(" ");
 assert.match(text,/adjacent enemy/);assert.match(text,/once per round/);assert.match(text,/cannot move/);
});
