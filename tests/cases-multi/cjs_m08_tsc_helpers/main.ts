// tsc's CommonJS output (TypeScript 5.9, esModuleInterop): __importStar / __importDefault (and __createBinding /
// __setModuleDefault) recognized by their code and decided statically from the target's shape: a built-in module, a tsc module
// with `export default`, one with only named exports, a mix, and a plain CommonJS module (module.exports = {...}).
import { run } from "./pkg/index.js";
console.log(run());
