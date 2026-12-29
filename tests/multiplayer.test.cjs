// Single-player campaign release: the existing relay is retained but deliberately not loaded.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const game=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8');
assert(!/<script[^>]+multiplayer\.js/.test(html),'Online relay must not load');
assert(!/id="multiplayer"/.test(html),'Multiplayer entry must not be visible');
assert(!/\bfunction connectLobby\(/.test(game),'Lobby creation is disabled for this release');
console.log('PASS single-player release: no multiplayer entry or relay connection.');
