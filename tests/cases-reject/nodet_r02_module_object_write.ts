// expect-error: using the whole built-in module buffer as a value
// tsn-types: node
// Writing a member of a built-in module object (Node allows buffer.INSPECT_MAX_BYTES = n) is not supported: refused at compile time.
// It used to compile into a dynamic property write on a non-existent C variable v_buffer (invalid C).
import buffer from "node:buffer";
(buffer as any).INSPECT_MAX_BYTES = 10;
console.log("set");
