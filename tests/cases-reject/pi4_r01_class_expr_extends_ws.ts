// expect-error: error[TSN2014]: objects with methods are not supported yet:
// A `class extends WebSocket` that is actually evaluated: still report explicitly as unsupported (it just no longer blocks other statements).
function open(url: string): WebSocket {
	const S = class extends WebSocket {
		tag = 1;
	};
	return new S(url);
}
console.log(typeof open);
