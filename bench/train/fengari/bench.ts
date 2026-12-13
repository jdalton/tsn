// fengari: the Lua 5.3 VM written in JavaScript: compile and run generated Lua programs (tables, closures, string library,
// metatables, coroutines, pcall), exchanging values through the C-style stack API.
import fengariNs from "fengari";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fengari: any = (fengariNs as any).default ?? fengariNs, { lua, lauxlib, lualib, to_luastring, to_jsstring } = fengari;
const progs = [
  (n: number) => "local function fib(n) if n < 2 then return n end return fib(n-1) + fib(n-2) end\nreturn fib(" + (15 + n % 5) + ")",
  (n: number) => "local t = {}\nfor i = 1, " + (2000 + n * 10) + " do t[#t+1] = (i * 7919) % 1009 end\ntable.sort(t)\nlocal s = 0\nfor i = 1, #t, 3 do s = s + t[i] end\nreturn s .. ':' .. #t .. ':' .. table.concat(t, ',', 1, 5)",
  (n: number) => "local words = {'" + words.slice(0, 10).join("','") + "'}\nlocal count = {}\nfor i = 1, " + (1500 + n * 9) + " do local w = words[i % #words + 1] .. (i % 7)\n count[w] = (count[w] or 0) + 1 end\nlocal keys = {}\nfor k in pairs(count) do keys[#keys+1] = k end\ntable.sort(keys)\nlocal out = {}\nfor i = 1, 6 do out[i] = keys[i] .. '=' .. count[keys[i]] end\nreturn table.concat(out, ' ') .. string.format(' %5.2f %x %q', #keys / 3, #keys, 'q')",
  (n: number) => "local V = {}\nV.__index = V\nV.__add = function(a, b) return setmetatable({x = a.x + b.x, y = a.y + b.y}, V) end\nV.__eq = function(a, b) return a.x == b.x and a.y == b.y end\nV.__tostring = function(a) return '(' .. a.x .. ',' .. a.y .. ')' end\nfunction V.new(x, y) return setmetatable({x = x, y = y}, V) end\nlocal p = V.new(0, 0)\nfor i = 1, " + (1200 + n * 7) + " do p = p + V.new(i % 5 - 2, i % 3 - 1) end\nreturn tostring(p) .. tostring(p == V.new(p.x, p.y))",
  (n: number) => "local function gen(k) return coroutine.wrap(function() for i = 1, k do coroutine.yield(i * i) end end) end\nlocal s = 0\nfor v in gen(" + (900 + n * 5) + ") do s = (s + v) % 1000003 end\nlocal ok, err = pcall(function() error({code = s % 7}) end)\nlocal ok2, e2 = pcall(function() local x = nil; return x.y end)\nreturn s .. ':' .. tostring(ok) .. ':' .. err.code .. ':' .. tostring(ok2) .. ':' .. (e2:match('nil value') and 'nil' or '?')",
  (n: number) => "local s = string.rep('" + word() + " ', " + (150 + n) + ")\nlocal up = s:upper():reverse()\nlocal c = 0\nfor w in s:gmatch('%a+') do c = c + #w end\nlocal r = s:gsub('a', '-'):sub(1, 30)\nreturn c .. ':' .. #up .. ':' .. r .. ':' .. (s:find('ta', 1, true) or 0) .. ':' .. math.floor(math.sqrt(c)) .. ':' .. (c // 7) .. ':' .. (c & 255) .. ':' .. select('#', string.byte(s, 1, 10)) .. ':' .. utf8.char(233, 26085)",
];
let h = 206, runs = 0, errs = 0;
for (let i = 0; i < 90; i++) {
  const L = lauxlib.luaL_newstate(); lualib.luaL_openlibs(L);
  lua.lua_pushjsfunction(L, (L2: any) => { const a = lua.lua_tonumber(L2, 1), b = lua.lua_tonumber(L2, 2); lua.lua_pushnumber(L2, (a * 31 + b) % 65521); return 1; }); lua.lua_setglobal(L, to_luastring("mix"));
  const src = progs[i % progs.length](i) + (i % 13 == 12 ? "\n))" : "");
  let st = lauxlib.luaL_loadstring(L, to_luastring(src)); if (st === lua.LUA_OK) st = lua.lua_pcall(L, 0, 1, 0);
  if (st === lua.LUA_OK) { runs++; h = hash(h, lua.lua_typename(L, lua.lua_type(L, -1)) && to_jsstring(lauxlib.luaL_tolstring(L, -1))); } else { errs++; h = hash(h, to_jsstring(lua.lua_tostring(L, -1)).slice(0, 60)); }
  lua.lua_settop(L, 0); lauxlib.luaL_dostring(L, to_luastring("return mix(" + i + ", 7) + collectgarbage('count') * 0")); h = hash(h, String(lua.lua_tonumber(L, -1))); lua.lua_close(L);
}
console.log("runs", runs, "errors", errs, "hash", h);
