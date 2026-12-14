# IR 与统一对象模型：数据结构和不变式（2026-12-07）

总纲见 [docs/architecture-v2.md](architecture-v2.md)。本文记录 tsn 核心 IR 与运行时对象模型的数据结构、不变式与实测设计决策。代码在 `src/`、`rt/` 与 `lib/`。

## 0. 总体

```
tsrs AST + checker ──(hir::lower, 每模块)──▶ HIR ──(mir::build, 每函数)──▶ MIR ──(analysis, 全程序摘要)──▶ Predictions
                                                                              │
                                                   (lir::specialize, 每函数 × 预测) ▼
                                                                             LIR ──(opt)──▶ LIR ──▶ C (release) / 机器码 (dev)
```

缓存键：HIR = 模块源码哈希 + 依赖模块的导出签名哈希；MIR = 函数 HIR 哈希；LIR = MIR 哈希 + 它读过的预测条目指纹 + 被内联函数的 MIR 哈希。

## 0.1 并行与增量编译（架构硬约束）

1. **查询式驱动**：每个产物是一个按内容哈希做键的查询（模块 HIR、函数 MIR、函数摘要、预测条目、函数 LIR、目标文件）。编辑后只重算变脏的查询；结果哈希不变就提前截断（函数体变了、摘要没变 → 调用者不重算）。
2. **身份全部内容寻址**：FuncId、HcId、常量名 = 内容哈希，不用计数器；生成顺序无关，并行生成的 C 可重现。
3. **只有 HIR 碰检查器**：HIR 把用到的类型解析成自己的类型表（TyId → 结构），之后各层不访问检查器，全是纯函数，可并行。检查器是否是瓶颈先测。
4. **IR 是每函数独立 arena**，构建后不可变、可跨线程（Send + Sync），没有全局可变状态。
5. **分析**：调用图强连通分量自底向上算摘要，独立分量并行；全程序 shape 流用约束求解 + 依赖跟踪的工作表，增量时只重新传播受影响部分。
6. **发射**：LIR→C 按函数并行，C 按单元并行 gcc；dev 在进程内用 Cranelift，不经 gcc。
7. **磁盘缓存**：内容寻址存储覆盖上述全部产物，跨进程、跨构建复用。

## 1. 统一对象模型（运行时，rt/）

### 1.1 值

- `TsnV`：8 字节通用值，NaN-boxing。
  - 非 NaN 的 double 原样存。
  - 装箱的 NaN 是 {`0x7FF8<<48`, `0xFFF8<<48`} 之一；算术结果直接取位（`tsn2_numr`），外来 double 在入口规范化（`tsn2_num` / `tsn2_canon`）。
    - 算术：拆箱的数、`+ - * /`、取负、`sqrt / floor / ceil / trunc / fabs`、C 的 `NAN`。操作数的 NaN 在这两个值里，结果也在。
    - 外来：类型数组 / DataView / Buffer 读出、其余 libm（`pow`、`fmod`…）、原生函数返回的 double。
    - 两个 NaN 是同一个 JS 值：Map / Set 的哈希先规范成 `0x7FF8<<48`；别处不许按位判断 NaN。写进类型数组的字节带着符号位（和 Node 一样：x86 上 `0/0` 写出 `FFF8`，`-(0/0)` 写出 `7FF8`）。
    - 数组元素类型 F64 holey 的空洞用保留的 NaN `0x7FF4000000000001`（rt/tsn2_arr.h），它不是这两个值之一；读出先查洞，洞不进算术、不装箱。
    - `TSN_V2_CHECK_PROOFS`（TSN2_VERIFY）下，每个直接取位的点断言结果不是 NaN，或是这两个值之一。
  - 其余 NaN 空间编码：int32（小整数快路径）、指针（对象、字符串、bigint、symbol 的 48 位地址）、undefined、null、true、false、空洞（hole，只在数组内部用）。
  - 指针都是 GC 指针，tracer 由高位标签判断。
  - bigint：高 16 位标签 `0xFFFA`（rt/tsn2_big.h），指向不可变的叶子块 `TsnBig2`（符号 + 绝对值，32 位 limb，规范化），块内不含指针。
- MIR 里的标量类型：`f64`、`bool`，再加上通用值 `V`。int 只出现在 LIR（范围分析证明之后）。

### 1.2 对象

```c
typedef struct TsnObj { const TsnHC *hc; /* 槽位紧随其后 */ } TsnObj;
```

- 所有 JS 对象共用这个头：类实例、字面量、字典、函数的属性对象、原型、arguments、Error。
- 数组、Map、Set、Promise、RegExp 等内建对象也是 `TsnObj`，各自的 hc 带有内建种类（`hc->kind`）和内部槽。
- 槽位的存储种类由 hc 决定：`f64`、`V`、`ptr`（已知非空对象指针）、`i32`。
- 一个对象分配之后大小不变。

### 1.3 隐藏类 TsnHC

```c
typedef struct TsnHC {
  uint32_t kind;          // 普通对象 / 数组 / 函数 / Map / ... / 字典模式
  uint32_t nkeys;         // 自有键个数（含溢出的）
  const TsnKey *keys;     // 插入顺序（Object.keys 顺序另由 has_index 规则得出）
  const uint32_t *hash;
  const uint16_t *loc;    // 每个键的位置：< ninline 为内联槽号；>= 0x8000 为溢出表下标
  const uint8_t *skind;   // 每个内联槽的存储种类
  const uint8_t *attr;    // 每个键的属性字节（W/E/C/ACC；NULL = 全默认）
  uint32_t ninline;       // 内联槽数（分配大小 = 8 + 8*ninline）
  uint32_t oflags;        // NOEXT、SPECIAL、HAS_INDEX、DICT ...
  struct TsnProtoInfo *proto; // [[Prototype]] 与有效性单元（IC 依赖）
  const TsnClassVT *vt;   // 类实例的方法表（静态类）；NULL 为普通对象
  const uint64_t *gcmap;  // 内联槽中哪些是 GC 指针（按 skind 生成）
  struct TsnHC *parent; /* 转移树 */ ...
} TsnHC;
```

- **编译期的 hc**：每个类、每个字面量 shape、每个被预测的对象类型，都由编译器生成 `static const TsnHC`。它们和运行时转移出来的 hc 是同一种结构，都挂在同一棵转移树上。运行时的根索引在启动时注册静态 hc。
- **溢出**：添加的键超出内联槽时，值放进溢出表 `TsnV*`。表的指针放在 hc 预留的一个内联槽里（`hc->ovf_slot`）。如果分配时没有预留，就走一个按对象地址索引的弱表。这条是慢路径，也是预测失败的去处。
- **存储种类冲突**：往一个 `f64` 槽写入非数字时，对象转移到一个新 hc，这个键改到溢出位置（`loc` ≥ 0x8000）。旧槽作废。对象从不原地扩大。
- **删除**：对象转到字典模式（`kind = DICT`，hc 私有），保留身份。
- **可选字段**：不存在就是 hc 里没有这个键。静态布局给它预留槽，存在与否反映在 hc 上，不需要存在字。

### 1.4 原型与方法

- 静态类：
  - `hc->vt` 给出方法表，静态派发不需要原型对象。
  - 原型对象在第一次被当作值使用时才物化，物化时方法表成为它的数据属性。
  - 物化之后写原型会使类变为"open"：hc 的 proto 有效性单元失效，该类的特化调用点走守卫失败路径。
- `Object.prototype` 等内建原型是真对象，惰性填充。

### 1.5 换原型与 Proxy（2026-12-07；典型场景：惰性 schema 包装——占位对象的原型是 Proxy，首次访问时 `Object.setPrototypeOf(占位, 真原型)` 并在占位上重跑构造逻辑）

原则：这两样都只在慢路径上付代价；没用到它们的程序一条指令都不多。预测错了只会慢，不会错。

**换原型（`Object.setPrototypeOf`、`Reflect.setPrototypeOf`、写 `__proto__`、`Object.create(p)`）**
- 原型属于 hc（§1.3）。换原型 = 对象换到“键序相同、proto 不同”的 hc，槽位不动、不搬对象。
- 查找：每个 hc 带一张小表 `proto → hc`（“换原型转移”）。没有就从 `proto` 的根 hc 起按原键序重放转移得到，再记进表里。所以同一来源、换到同一原型的对象仍共享 hc，IC 仍然单态。
- 正确性来源：所有快路径（IC、特化后的守卫）比较的都是 hc 指针，换了 hc 自动不命中。不需要通知任何调用点。
- 被当作原型的对象（出现在某个 hc 的 proto 里）带 `is_proto` 标志、独占 hc。对 `is_proto` 对象的增删属性、换原型都递增全局“原型纪元”；命中在原型链上的 IC 和“未命中”IC 都要校验纪元。
- `Object.preventExtensions`/`freeze`/`seal`：同样是到另一个 hc 的转移（hc 上的标志位），不是对象上的标志。

**Proxy**
- 一种新的对象 kind：`TSN2_K_PROXY`，布局 `{hc, target, handler}`，hc 是全程序唯一的 proxy hc（可调用的 proxy 另一个）。撤销后 target/handler 为 null。
- 语义操作只有一处定义：运行时的通用入口（Get/Set/Has/Delete/OwnKeys/GetOwnProperty/DefineOwnProperty/GetPrototypeOf/SetPrototypeOf/IsExtensible/PreventExtensions/Call/Construct，共 13 个内部方法）在慢路径开头按 `hc->kind` 分派；proxy 走陷阱（含规范要求的不变量检查），普通对象走原逻辑。
- IC 从不为 proxy hc 填表，所以 proxy 接收者永远走慢路径，普通接收者的快路径不变。
- **Proxy 在原型链上**（lazySchema 就是）：`[[Get]]`/`[[Set]]`/`[[Has]]` 的原型链遍历遇到 proxy 时调用它的陷阱并传 receiver。遍历途中遇到过 proxy 的那次查找，结果不许进 IC（原型命中和未命中都不许）；自有属性命中不受影响，照常缓存。
- `Reflect.*` 是这 13 个内部方法的直接暴露，用 C 写在 rt（它们就是原语，不适合用 TS 写）。

**预测层（predict.rs）的规则**
- `new Proxy(...)` 的结果 shape 是 ⊤（未知）。
- 对象流进 `setPrototypeOf`/`__proto__` 写/`Reflect.setPrototypeOf`/`preventExtensions` 一族，等同于逃逸到未知代码：它（及别名）的 shape 证明作废，访问点保留守卫。“已证明、无守卫”的访问点要求对象没有这种流出。
- 类的 `prototype` 对象若流进任何未知位置或被上述操作碰到，该类转为 open（§1.4）。

### 1.6 函数源码文本（`Function.prototype.toString`）（2026-12-08；起因：openai `EventStream.mjs` 在初始化时对 `Blob`/`File`/`Headers`/`Buffer` 调 `Function.prototype.toString`）

**存储**：不为每个函数存一个字符串。
- 每个模块的源码文本只嵌一次，是该模块自己的只读数据块 `sb_<内容哈希>`（节 `tsn2_srcb`）。
- 函数的元数据是 `{代码指针 e_<id>, 块, 起点, 终点, 种类}`（`TSN2_FNSRC`，节 `tsn2_src`），放在函数自己的 TU 里，紧挨 TsnLoc 数据。每个 TU 一段节数组，没有全程序表。
- 分片模式下，一个模块拆成多片时，块只定义在其中名字最小的那片，其余片 `extern` 引用（src/emit_c_fnsrc.rs）。
- 运行时（rt/tsn2_fnsrc.h）在 `__start_tsn2_src..__stop_tsn2_src` 里按代码指针线性查找，查到后现切片，什么都不缓存。toString 很少调用，线性查找可以接受。
- 单元缓存不受影响：这些数据不进 Unit，由 link 阶段从 HIR 的 `Module::fsrc` 生成。
- 二进制增长超过 15% 时，先报数字，再考虑给每个块加 deflate。

**文本**：
- JS 文件：源码原样切片。包括 `class … {}`、`async`、`*`、getter/setter、方法、箭头函数和内部注释。
  - 起点跳过前导空白和注释，并跳过 `async` 以外的修饰符（`export`/`default`/`declare`/`static`/访问修饰符/`readonly`/`override`/`abstract`）。这与 V8 一致：`static foo(){}` 给出 `foo(){}`，`export class A {}` 给出 `class A {}`。
  - 类给出整个 class 节点。
- TS 文件：给出 Node strip-types 之后的文本。被擦除的类型语法换成等长空格，换行保留，所以偏移不变（src/hir_src.rs）。擦除范围包括：
  - 类型标注、返回类型、`as`/`satisfies`、非空 `!`、可选 `?`、确定赋值 `!`；
  - 类型参数和类型实参、`implements`；
  - 访问修饰符、`readonly`、`override`、`abstract`、`declare` 成员、无体重载、索引签名、`this` 参数；
  - interface 和 type。
- 不可擦除的 TS（enum、namespace、参数属性、装饰器、`<T>x` 断言）：函数文本里含有这些语法时，按名字拒绝（unsupported，说明含有哪种语法）。绝不返回未剥离的 TS。

**原生形式 `function name() { [native code] }`**：
- lib/js 的全部函数，以及首行注释带 `// @native` 的 lib/node 文件。
- 绑定函数、C 写的内置函数、`TSN2_FN_BUILTIN` 标记的函数。
- 可调用的 Proxy（按规范）。
- 不可调用的 `this`：抛 TypeError "Function.prototype.toString requires that 'this' be a Function"。
- lib/node 中在 Node 里也是 JS 的类（Blob、File、Headers、Buffer、streams、EventEmitter 等）给出 lib 的源码文本（剥离后）。这是已知差异：文本是 tsn 自己的实现，不是 Node 的（见 docs/known-differences.md）。

**关闭**：`TSN_V2_FN_SOURCE=none` 时不嵌块，也不生成条目。程序里带弱符号 `tsn2_fnsrc_none`，用户函数的 toString 抛 TypeError，消息里写明这个开关。默认开启。

## 2. HIR（src/hir.rs）

按模块生成一棵带类型的树。只做两件事：名字解析到声明身份（`DeclId`），以及解糖。

- 节点有表达式、语句、函数、类、模块五种。每个节点都带 `TyId`，即检查器类型的规范化身份（声明身份加类型实参）。
- 解糖覆盖：解构、可选链、`??`、默认参数、展开、for-of、for-in、模板字符串、类字段初始化、参数属性、getter/setter、枚举、命名空间、CommonJS 包装。
- 不做：任何表示决定，任何库识别。

## 3. MIR（src/mir.rs）—— 语义的唯一定义处

### 3.1 结构

```rust
pub struct Func { pub id: FuncId, pub params: Vec<ValId>, pub blocks: Vec<Block>, pub kind: FuncKind /* Normal|Generator|Async|AsyncGen|Ctor|Method|Arrow */, pub captures: Vec<CaptureId> }
pub struct Block { pub params: Vec<ValId>, pub insts: Vec<Inst>, pub term: Term }
pub enum Term { Jump(BlockId, Vec<ValId>), Branch(ValId, BlockId, BlockId), Return(ValId), Throw(ValId), Switch(..), Unreachable,
                Yield { val: ValId, resume: BlockId }, Await { val: ValId, resume: BlockId, reject: BlockId } }
pub struct Inst { pub dst: Option<ValId>, pub op: Op, pub ty: MTy, pub exc: Option<BlockId> /* 可能抛出 → 异常边 */, pub src: SrcLoc, pub hint: TyId }
pub enum MTy { V, F64, Bool, Obj }   // MIR 只有这几种表示
```

`Yield` 和 `Await` 是终结符：生成器和 async 函数在 MIR 里就是普通 CFG，到 LIR 才拆成状态机（帧对象 + 恢复点 switch）。

### 3.2 操作（节选，完整表见 mir.rs）

| 类 | 操作 |
|---|---|
| 值 | `Const`、`Num2V`/`V2Num`（ToNumber 语义）、`ToStr`、`ToBool`、`Typeof` |
| 运算 | `Add`（JS + 语义：字符串拼接/数字加法）、`NumBin(op)`、`Cmp(op)`、`StrictEq`、`LooseEq`、`Neg`、`BitOp` |
| 对象 | `NewObj(hc_hint)`、`Get(o, key)`、`Set(o, key, v)`、`Define(o, key, desc)`、`Delete`、`Has(in)`、`GetIndex`、`SetIndex`、`OwnKeys`、`GetProto`、`SetProto`、`InstanceOf` |
| 调用 | `Call(f, this, args)`、`Construct(f, args, newTarget)`、`CallDirect(FuncId, this, args)`（解析得出的目标）、`Builtin(BuiltinId, args)`（内建库入口） |
| 闭包 | `MakeClosure(FuncId, captures)`、`LoadCapture`、`StoreCapture`（被捕获且被写的变量是一个单元格） |
| 迭代 | `GetIterator`、`IterStep`、`IterClose`（for-of 解糖后的结果） |

- 规则 1：**每种 JS 语义只有一个操作**。比如 `+` 只有 `Add`，属性读只有 `Get`。特化是 LIR 的事。
- 规则 2：**会抛异常的操作都带 `exc` 边**，求值顺序就是指令顺序。
- 规则 3：`hint` 只是检查器类型，**不影响语义**，只供分析和预测使用（§3.6 正在试验改变这一条）。

### 3.3 预测（src/predict.rs）

`Predictions` 按 `(FuncId, InstId)` 存储：

- `shapes: SmallVec<HcId>`：可能的 hc 集合，标记"已证明"或"推测"；
- `num: Int32 | F64 | Unknown`；
- `escape: NoEscape | Escapes`；
- `callee: SmallVec<FuncId>`。

来源有四个：类型提示、全程序 shape 流（MIR 上的约束传播）、整数范围、AGO 文件（`*.tsn-hints`）。

**不变式：预测表从不影响 MIR，只影响 LIR。**

### 3.3.1 内联之后的预测：增量（`src/predict_inc.rs`，2026-12-08）

内联（src/inline.rs）不改语义，只把一些函数（“变了的函数”）里的调用换成被调者的副本。所以内联前那次求解的不动点仍是新程序的合法起点：
- 副本里造分配点的指令沿用它所复制的那条原指令的分配点（`inline::Prov` 记录来源，可经过多层内联复合；带守卫内联的后备调用算原调用）；原分配点已逃逸时（例如 lib 数组方法自身的函数体：方法逃逸，函数体是在未知值上跑的），副本另开新分配点，事实从空开始；
- “已知已初始化的模块变量”沿用（新程序的一次运行就是旧程序的一次运行）；
- 只把变了的函数的值清空重算（按函数序号入队）；它们写进共享事实（流节点、逃逸、未封闭）时照常合并：通常旧事实已包含它，什么都不会再跑；包含不了时，按正常工作表唤醒读者。事实只从旧不动点往上长，终点是新程序的不动点，所以无论哪种情况结果都可靠。
- 代价 ∝ 变了的函数 + 长大的事实能到达的部分。`TSN_V2_PREDICT_CHECK=1`（v2-try 默认开）断言结果是新程序的不动点（所有函数再跑一遍，任何事实都不许变）。从头求解不能拿来比：它得到最小不动点，增量求解得到旧事实之上的一个不动点（可能更大）。
- 传递函数对“空值”严格（2026-12-08）：某个操作数还没有值的指令不产生值、没有副作用（SSA 操作数支配使用处，不动点上操作数为空即该指令从不执行）。这样所有传递函数单调（之前在空值处不单调：空值的 `num_of` 是任意数），加上 k-限制只看合并后的事实、Top 吸收，任意工作表顺序都到达同一个最小不动点（§3.4 第 5 条）。pi 上用 `TSN_V2_PREDICT_ORDER=rev|fifo`、单线程对比默认顺序：C 完全相同（tools/pi/v2-predict-order.sh）。

阶段 2（模块变量已初始化）不再从头重解：假设—验证。先假设所有不看调用图就能通过检查的变量都已初始化，求解；再用解出的调用图重新检查，把通不过的变量去掉（它们的读取加上 undefined，事实只会长大，从当前状态继续求解），直到所有假设的变量都通过。可靠性：任取一次运行中第一个“在写入前读取了假设变量”的读取；它之前的一切都符合事实（假设到那时都成立），所以它之前发生的调用都是解出的调用图里的边，检查就会去掉这个变量，矛盾。

pi（1.79 M 条 MIR 指令，内联后 2.12 M）：求值次数 82.2 M → 24.0 M（第一次 15.7 M，含 1 轮重新检查；内联后 8.3 M，7584 个变了的函数，共 81.9 万条 MIR 指令，每条约 10 次）；预测阶段 10.4 s → 4.0 s（同一台机器）。

### 3.4 求解器的硬约束（2026-12-07；起因：`pi` 上无界全程序求解在 15.8 万个分配点上耗时过长）

预测从不决定语义，所以“没有事实（Top）”永远是合法结果。求解器因此必须：
1. **可整体跳过**：`TSN_V2_OPT=none` 不运行求解。
2. **格的高度有界**：任何集合型事实（分配点集、被调函数集、hc 集、元素种类）都限 k 个元素（先取 4），超过即 Top；Top 吸收，且任何传递函数遇到 Top 都 O(1) 返回 Top，不枚举。
3. **按事实的工作表**：一个事实变了只重算读它的那些点；每个事实至多变“高度”次，总工作量 O(边数 × 高度)。不允许“重跑整个函数/模块的读者”。
4. **总预算**：求值次数与 MIR 规模成正比的上限，超过后剩余事实全部置 Top，并在 TSN_PROF 输出里记一行；绝不挂起。
5. **确定性**：结果与工作表顺序、线程数无关（§0.1）；单元缓存键只含该单元实际读到的事实。
6. 之后为增量编译改成“按模块摘要”求解（模块的导出事实是摘要，跨模块只读摘要）；现在不做。


### 3.5 Proofs: facts that remove checks (2026-12-08; on by default, `-proofs` turns it off)

A *proof* is a fact of the final solve (after `predict_again`; never an AGO hint: hint clones stay speculation) that LIR
uses with no run-time check and no generic path behind it. It rests on the solve being a closed-world points-to analysis
(§3.3, §3.4): every operation the solve does not model makes its operands escape, and an escaped site's fields read as Top.
So a fact about a site that never escaped holds for every object of that site in every run.

**(a) Class instance layout** (`predict_class.rs` `inst_keys_proven`, `IPred::InstSlot(_, slot, true)`, LIR `TSN2_PINST`).
Every object of instance site `s` has the keys K at inline slots 0..n-1 as own writable data properties when:
1. `s` never escaped. That covers `delete`, `Object.defineProperty` / `defineProperties` / `__defineGetter__` /
   `__defineSetter__`, `setPrototypeOf` and `__proto__` writes, `Object.assign` and spread, `Reflect.*`, freeze / seal /
   preventExtensions and every other unmodeled native: all of them are unmodeled, so their operands escape. (Since 12-10
   freeze / seal / preventExtensions are modeled: the frozen fact below.)
2. K = the keys the constructor chain certainly defines before `this` can be observed (`own_certain`); |K| fits the
   inline capacity of both allocation paths (≤ clamp(`inst_hint`, 4, 32)); no `__proto__` key; no field node of `s` for a
   key outside K; no element or computed-key node.
3. Every class on the chain (to the base, at most `MAX_DEPTH`): its class and prototype sites never escaped, `new.target`
   only passed to `super`, it never returns another object, no key of K is an accessor on the chain, a single parent class.
   The prototype chain ends at an Object.prototype that nobody can extend (the INH rule below): `chain_closed` and not
   `objproto_acc`.
4. The access is not inside a class constructor (a constructor also runs on derived instances, which are other sites).
   Several receiver sites are allowed when all give the same slot.

**The frozen fact** (2026-12-10; `predict_natives.rs` `integrity_call`, `G::integ`; tests
v2_opt_122, v2_opt_123, v2_rt_45). `Object.freeze(x)`, `Object.seal(x)` and `Object.preventExtensions(x)` of the built-in
(`gobj_key_fixed`; freeze pinned through GOBJ_DIRECT) return `x` and change only attributes and the hidden class: every
key stays at its slot with its value. So they are no reason to escape. For each site `s` of `x`:
- an object literal, a class instance, a class prototype or a function / class site: `s` is marked *integ* ("may have an integrity level on some path"); it does
  not escape and is not unsealed (no key is added: a read-only parameter's rule, which escapes an unsealed site, still
  holds); its field nodes keep their values (a failed write adds nothing the solve did not already join). Any other site (array, cell) escapes as before; an array is marked
  integ too.
- Gate: once `s` is integ, no prediction that a write to `s` or a new key of `s` succeeds unchecked is made, on any path
  and in every copy (AGO-hinted clones included: they take the same facts):
  - (a) `InstSlot` proof for a write (`SetProp`, `DefineField`): not proven, so the hidden-class guard decides (a frozen
    instance has another class: the generic path throws). A read stays proven: the keys, slots and values are unchanged.
    Private names are not affected by integrity levels and keep their proofs.
  - literal `Slot` (sealed) and `Guard` predictions: none for integ receivers (the literal's class is not the frozen
    object's: the inline cache reads, the generic path writes); the `Hc` assume: not on an integ site.
  - arrays: no `Arr` / `ArrF64` / `ArrMaybe` element store on an integ array (the proven-array in-bounds store tests no
    integrity level); `ArrPush` / `ArrIter` already require "not escaped".
  - a class whose prototype is integ: no `NewInst` with its keys and no instance-layout proof (`new_inst`,
    `inst_keys_proven`): a read-only key of the frozen prototype makes `this.k = v` throw instead of adding `k`.
- Writes in a constructor before it freezes `this` are not affected: a constructor's accesses are never proven (item 4)
  and its guarded ones meet the class it had before freezing.
- **Arrays frozen out of sight** (2026-12-10; `predict_integ.rs`, test v2_opt_127). An escaped array can reach an
  integrity-changing built-in through code the solve does not follow. No run-time test is added to the store; a
  whole-program flag `untracked_integ` decides instead. The built-ins: Object.freeze / seal / preventExtensions,
  Object.defineProperty / defineProperties (an index or `length` made read-only or non-configurable),
  Reflect.defineProperty / preventExtensions, `__defineGetter__` / `__defineSetter__`. The flag is set when
  (a) one of them is called by name (also as `o.freeze(x)` on any unknown `o`, or a method so named of an escaped
  object) with an unknown target — except calls that cannot touch an element: the target is the global object or
  `G.prototype` of a built-in G other than Array; the key is a constant naming no index and not `length`, or a symbol;
  the descriptor is a literal `{ value?, writable: true, enumerable?, configurable: true }`; `defineProperties`' map is a
  known literal without such keys; or (b) one of them is read as a value: `o.freeze` on an unknown `o` used other than
  tested or converted (`typeof`, truthiness, `===`, `String(v)`), `o[k]` / `o[k](...)` on an
  unknown `o` with k possibly one of the names, `Reflect.get(t, k)` / `getOwnPropertyDescriptor(t, k)` of an unknown t
  with such a k, `getOwnPropertyDescriptors(t)`, or the global Object / Reflect itself going anywhere as a value. A
  visible call on array sites marks them integ (above). When the flag is set, no escaped array site gets an unchecked
  element store (`Arr` / `ArrF64` / `ArrMaybe` on a SetElem); unescaped ones keep theirs. Every condition is monotone,
  so the flag does not depend on the worklist order; `TSN_V2_COLLECT=1` and `TSN_V2_STATS=guards` print it with the
  least place that set it. Not covered because the runtime has no such state: element attributes other than the plain
  ones (`defineProperty(a, i, { writable: false })` is "not supported yet" in rt `tsn2_define_own`), and sloppy-mode
  silent failure (v2 gives every failed [[Set]] strict semantics).

**Parameter summaries** (12-10; `predict_ro.rs`, test v2_opt_126). A parameter is *read-only* when its function only
reads named or computed keys of it, tests it (truthiness, nullish, `!`, `typeof`, `===`), hands it to `Array.isArray` /
`Object.hasOwn`, or passes it to a read-only parameter of a function it calls directly (a greatest fixpoint over the
program; the callee's keys count as the caller's). When such a parameter is unknown — its function escaped (unknown
callers), it is Top already, or the k-limit is about to make it Top — an unescaped, unsealed object literal flowing into
it whose own data properties include every named key read stays out of it: the literal does not escape, all its
contents do (`leak_contents`), and the parameter becomes Top. Conditions read as facts at that point (they only grow, and
the caller runs again when one does): a computed-key read needs no accessor that Object.prototype may have, a built-in
must be intact. After inlining (`predict_again`) the summaries are recomputed for the whole program and every literal kept
out of a parameter that no longer qualifies escapes.
Extensions (2026-12-10, test v2_opt_131): a by-value captured slot (`EnvVal`, the closure never writes it as a cell)
has a summary like a parameter (`NK::Env`); a function whose every return is the same parameter j or a primitive
constant (`ret_params` / `ret_consts`) gives each caller its own argument j back (`call_fn`), its `Ret` node keeps no
sites, and a caller may use such a result read-only like the argument; a block parameter that only one of ours reaches
(`p = p === undefined ? {} : p`) is that one; `x == null` / `x != null` is a test (no conversion of either side, also in
the transfer function); the rule also applies when the incoming value is Top; a named key the literal lacks qualifies
when Object.prototype reads as `undefined` for it (`inherited_obj`, no accessor; TSN2_VERIFY's ro mark catches a getter
added at run time). A parameter whose function reads no key of it (only tests, `Array.isArray` / `Object.hasOwn`, read-only
calls that read none, returning it) keeps every unescaped object out, literal or not, and leaks nothing (12-10 evening).
**Values only tested** (`test_only`): a value whose every use is a test (truthiness, nullish, `!`, `typeof`, `===`,
`== null`, a branch) or an argument of a direct call to such a no-read parameter whose result is itself only tested or
unused. A computed-key read with such a result leaks nothing of an object literal and does not escape a class instance
whose chain has no accessor the solve follows (none escaped) and none on Object.prototype (`inst_read_quiet`).
Step 3 (12-10 night, tests v2_opt_134..136): an empty literal `{}` (no shape: built key by key) qualifies like a literal
with keys (`ro_lit`; not a class's prototype or instance). A class instance qualifies when every key the function reads
by name is a field each constructor of its classes certainly assigns (`ro_inst`: an own data property, found before any
prototype accessor), it reads none by a computed key and the instance has no accessor of its own; its fields' values
leak (`leak_inst`), its [[Prototype]] does not. More uses count as read-only: `x instanceof C` when the program names no
`Symbol.hasInstance` anywhere, `k in x`, `RequireObjectCoercible(x)` of a destructuring (the result is x), and a call of a
by-value captured function that every closure of the caller captures as the same function of the program (`env_fns`: a
nested function declaration) is a direct call. The values in the function that are such a parameter (`Alias`: the
RequireObjectCoercible result, a block parameter only it reaches, a call returning it) drop the kept-out objects with the
parameter's own value when it turns Top (`ro_alias`), else their old objects would be absorbed into Top and escape.
The captured function's slot itself is then a use that is not read-only (it is called). An escaped closure's by-value
slots are not Top (only its parameters and `this` are): the rule does not fire on them for the escape alone.
Also step 3 (bigint-crypto's jsbn, tests v2_opt_137): a read of an object site at a number key (`o[i]`, i a number) gives
what its number-named keys hold, its `Elem` / `Dyn` and fields so named, and so up its prototypes while they are
constructor functions' prototype sites or literals, then Object.prototype's (`undefined` unless a number key was written to
an unknown object; no accessor there) (`num_read`): no accessor runs, nothing else of the object is handed out, it
neither leaks nor escapes; a new field named by a number re-runs those reads. A store of a key a leaked site lacks that
creates a data property (a named key other than `__proto__`, a number key) does not make it escape (`unseal_store`): what
it stores escapes anyway. A Top value in a field of a followed constructor-function site or prototype is a stored value,
not an unknown getter (`fsite_get` / `proto_get`: only an escaped site may hold one). `n.toString(r)` / `toFixed` /
`toPrecision` / `toExponential` / `toLocaleString` on numbers give a string, `valueOf` a number, while Number.prototype is
intact for the key (`number_method`; before, the generic path made the result Top and the arguments escape).

**Built-in constructor sites** (12-10, `predict_bctor.rs`, tests v2_opt_129 / 130): `new WeakMap()` / `new WeakSet()`
without arguments are sites (`SiteKind::Weak`) while the global is the program's: set / get / has / delete / add of the
intact prototype keep the keys from escaping and the values in the site; anything else escapes it. `new Array(...)` /
`Array(...)` are array sites (one number argument: holes). `x instanceof F` with F a known, unescaped function without
`Symbol.hasInstance` and not derived runs no code (no escape). **Copies** (`predict_copy.rs`): `Object.assign(t,
...srcs)` and object spread of a sealed literal without accessors run no code of it, so the source does not escape; its
named keys are copied to the target's same keys (`define_own`) and its computed-key node to the target's Dyn; a source
that gains a key or escapes later gives the targets Top in their Dyn (`copied_to`, `copy_lost`). Other sources escape
and give the target Top in its Dyn. **Defined properties** (`predict_defprop.rs`, test v2_opt_132):
`Object.defineProperty(o, "k", literal data descriptor)` on an unescaped literal / instance of the program (no class or
prototype object, no accessor) defines k with the descriptor's value; the target is marked `integ` (no shape or slot
proof), the descriptor does not escape; Object.prototype must give `undefined` for every descriptor key it lacks. `BigInt(x)` of the intact global is a bigint.
**Array.from(a)** of unescaped arrays without own named keys (Array global intact, the Array.prototype model on or the
built-ins sealed) is a new array site of their elements and `undefined` (holes). **The Array.prototype method model**
(`predict_lib.rs` `may_write_array_proto`, TSN_V2_LIB_WHY prints why it is off) no longer turns off for prototypes that are
only read: `Object.getPrototypeOf(x)` / `Reflect.getPrototypeOf(x)` results compared or handed to `Object.create`,
`super.m` lookups, `class X extends Array`, the `.prototype` of a class held in a module variable that only ever holds
classes of the program, and a property no array operation reads (`harmless_key`: not an index, not a key of
Array.prototype or Object.prototype; `Symbol.toStringTag` by `defineProperty`) written to a possible Array.prototype. It
had been off for 20 of the 29 table libraries (lib's bytes.ts class prototypes); now for 2 (fflate's for-in over a
function's prototype, lru-cache's phi of `Array`). A lib method called on a value that may also be undefined / null
(`entries?.find(cb)`) is modeled on its arrays (the method throws on the rest).

**Object.prototype** (fixed first, commit c1087717d, test v2_opt_30). A key an object lacks is inherited. The solve
reads it as `undefined` only when Object.prototype cannot have it: a named [[Set]] on a Top receiver records the key
(`write_unknown`). A computed-key write on Top, or a definer (`defineProperty`, `defineProperties`, `__defineGetter__`,
`__defineSetter__`, `assign`, `Reflect.set`, `setPrototypeOf`) called with a Top target, makes every key possibly
inherited (`NK::Inh(ALL)`). Reading a definer off a Top value as a property or computed key (`INH_LEAK`) makes every later
unknown call with a Top operand count as a definer. An inherited accessor (`objproto_acc`) makes missing-key writes escape
the object and the value.

**(b) Method loads** (`FuncPred::pure_loads`, LIR `MethodChk`). `o.m(...)` with a Direct target found on the class
prototype chain (`method_value`), the callee capturing nothing: the [[Get]] has no effect and its value is the target. So no
load is emitted. A GetProp whose result is unused and whose `method_value` is known is dropped the same way.

**(c) Unreachable code** (`predict_reach.rs`). With strict transfer functions (§3.3.1), an instruction
with an operand that has no value never executes. In each block the *cut* is the first point that never runs: an empty
block parameter (0), the first instruction with an empty operand, or the terminator if one of its operands or jump arguments
is empty. Blocks are reached from the entry through the exception edges of instructions before a cut, and through the
terminator's edges when the block has no cut. LIR replaces each cut with a shared trap and drops unreached blocks.
- The trap is loud and never UB: `tsn2p_unreachable("<file>:<line>")` prints
  `v2: internal error: reached code the solver proved unreachable (<loc>)` and aborts. It is never `__builtin_unreachable`.
- A function that is not a module init, has no lib binding, never escaped and never received a `this` (`never_called`)
  gets no body, only a trap stub (its address may still be taken).
- Only from a complete solve. An exhausted budget gives no predictions at all (`over_budget`: Top everywhere), never the
  empty fact. `finish` asserts `work <= budget` before reading traps.
- Soundness depends on every transfer function giving a non-empty result whenever the operation runs normally. Holes
  found and fixed: a derived class without a constructor runs its parents' constructors (`construct_on`, the runtime's
  `super(...args)`); bigint receivers of get / get_elem / call_method.

**Checking: `TSN_V2_CHECK_PROOFS=1`** (also `TSN_V2_OPT=…,checkproofs`). The C is compiled with `TSN2_VERIFY`, and every
proof becomes an assertion: `tsn2p_inst_chk` checks the slot key and `TSN2_PMETHOD` checks the loaded method against the
direct target. Unreachable code keeps its original code and counts its hits instead (`tsn2p_unreach_hit` prints the first
20). The corpus and tests/v2 must be green in this mode before `proofs` is on by default. The queue gate samples it
(tools/v2-gate.py `--extra-opt`).

**Incremental compilation.** Proofs read whole-program facts that only grow in the incremental solve, so inlining can
revoke a proof but never keep a wrong one. The proof flags (`InstSlot.proven`, `pure_loads`, `traps`, `dead_blocks`,
`dead_fn`, `check`) are part of `FuncPred::fingerprint`, so an edit that revokes a proof changes exactly the units that
used it. With per-module summaries (§3.4 item 6), "never escaped" and "Object.prototype keys written" must be part of a
module's exported summary.

### 3.6 类型作为事实（2026-12-08；实验开关，默认关，`TSN_V2_TYPES=off|report|debug|on|known|trust`）

起因：早期曾讨论是否将类型不符视为未定义行为并另设严格模式，而 §3 规则 3 让类型只当提示。结果是编译器要靠全程序求解
重新得到源码里已写明的类型，求不出就生成“守卫 + 快路径 + 通用路径”：又慢又大，还要靠循环的第二份副本补救。

**规则**：有类型的 TS 源码里，一个值的静态类型是事实；求解器已证明的不加检查，证不出的在值的定义点检查**一次**
（`TypeChk(v, TF)`），失败抛出带源码位置的 TsnTypeError，没有通用路径。之后被它支配的使用全部按 TF 编译。
检查保留而不是真的 UB：数字检查只是一次比较，失败块是共享的冷代码，换来的是绝不悄悄算错（不变式 4）。

- **TF（封闭的小格）第一阶段**：number、string、boolean、bigint、它们与 undefined/null 的联合。对象形状、类、数组元素种类
  不在第一阶段（对象是否满足结构类型不能用一次比较检查）。
- **只有 HIR 碰检查器**：HIR 把类型翻成 TF 挂在指令上（取代 hint 的这一用途），MIR 之后是纯数据。
- **进求解器**：`TypeChk` 的结果 = 操作数事实 ∧ TF（单调）。Top 在这里被截断，不再向下游扩散——这是预期的主要收益。
- **检查点**：参数入口；未解析调用的返回；属性/下标读取；捕获变量与模块变量的读取；`as`/类型谓词之后。求解器已证明的全部消去。
- **不信任的类型**（不产生 TF）：any/unknown；非空断言 `x!` 去掉的 null/undefined；未开 strictNullChecks 的文件；有类型错误的文件；
  **下标读取 `a[i]` 与索引签名一律加上 undefined**（TS 本身在这里不可靠，越界是合法程序）；可能未初始化的 let/类字段。
  .js 文件没有 TF；.d.ts 描述的值是 JS 来的，照规则在读取处检查。
- **偏离**：类型说谎的程序会抛 TsnTypeError，Node 不会。记入 docs/deviations.md。`off` 模式与 Node 逐字节一致，仍是语料门槛的标准。
- **增量**：类型是检查器给的，编辑一个模块只影响引用它的声明的单元，比全程序事实更稳定；TF 进单元指纹。

**先量后做**：
1. `count`：行为同 off，但在每个检查点计数并打印不符的位置（去重）。跑 15 个长时间程序、全语料、pi（offline 命令 + e2e）。
   得到：真实代码里类型说谎有多少处、分别是哪类；检查点里求解器已证明的比例。
2. `on`：15 个程序的时间（v2 off / on / v1 / node / go）与 .text；pi 的 .text、`--version`、e2e。
3. **采用条件**：pi 上不符的位置为 0 或都能归到上面“不信任”的一条通用规则；并且 15 个程序几何平均快 ≥15%，或 pi 的 .text 小 ≥15%。
   不满足就如实报，不采用。

**Two kinds of builds** (2026-12-08; `src/types.rs`, `src/hir_types.rs`, `src/lir_typechk.rs`, `rt/tsn2_types.h`):
- *Debug* finds type lies early. Every point is checked, proven or not, and object types are checked too. The description of
  a type (`hir_types.rs desc`) holds primitive kinds, arrays and their elements, objects and their properties, and
  callables, two levels deep. Types declared only in `.d.ts` files count as "some object". The check runs no user code: an
  accessor or a Proxy matches. Besides the points above, `x!` and an `any` value given to an annotated variable are checked.
  The generated code relies on nothing (the value passes through the point), so the program behaves as `off` until a mismatch.
  `debug` throws a TypeError naming the place, the expected type and what does not fit. `report` (old name `count`) writes
  the same message to stderr once per place and goes on (`TSN2_TYPES_OUT=<file>`: to a file, with the points that ran).
- *Release* uses the primitive facts only. `on`: checked once where not proven. `trust`: never checked (measurement only).
- Proven checks are removed from MIR before inlining and after it (`types::drop_proven`), so a program whose types the
  solve already knows compiles to the same code as `off`.

**More that is not trusted** (found while building it):
- a property or a captured / module variable has its *declared* type, never the narrowed one (narrowing survives calls);
- `void` says nothing (a `() => void` callback may return anything);
- whatever is inferred from an element read includes undefined: the facts are computed by a checker with
  `noUncheckedIndexedAccess`; what is inferred from `x!` gets null and undefined back;
- files under lib have no facts (their argument checks are Node's).

**Release builds trust only what TypeScript source declares** (2026-12-08; supersedes ".d.ts … checked where read"
above). What a `.d.ts` describes (@types, libraries, lib.*.d.ts), `x as T`, `x!` and element reads give no TF. Such a value is
not checked where it is given to a declared place either: the point marks it (`AV::ext`), the mark follows it through the solve
(variables, parameters, fields of tracked objects), and a check it can reach is left out (`IPred::TyPass`).
Limit: the mark is lost in what the solve does not track (a field of an escaped object reads as Top), so a lie can still throw
there. `TSN_V2_TYPES=known` closes that hole by not checking Top at all, which leaves almost nothing to check.
Debug builds still check all of these.

**Adoption bar** (2026-12-08): the 15 programs are fully proven without types, so they only must not regress. Instead:
the library programs (`tools/v2-types-libs.sh`) 15% faster (geomean) or pi's .text 15% smaller; pi's CPU time is reported too.

**Result** (2026-12-08): release builds do not trust unverified declared types directly (libraries were only 2–3% faster, and `pi` was no smaller than a control without types); `on`, `known` and `trust` remain experimental switches. Debug type-check builds remain supported: [docs/v2-types.md](v2-types.md).

## 4. LIR（src/lir.rs）

- SSA，类型：`F64 I32 I64 Bool Ptr V`。
- 操作：
  - 机器级运算；
  - `LoadSlot(o, off, kind)`、`StoreSlot`（带写屏障标记）；
  - `CheckHC(o, hc) → 失败块`；
  - `ICGet/ICSet`（内联缓存）；
  - `Alloc(hc)`（可被标量替换）；
  - 调用（直接/间接/运行时）；
  - `Box/Unbox`；
  - 帧操作（状态机）。
- 特化：每条 MIR 指令按它的预测选一种 LIR 展开。比如 `Get`：
  - 已证明单 hc → `LoadSlot`；
  - 推测的 ≤4 个 hc → `CheckHC` 链，未命中走 `ICGet`；
  - 无预测 → `ICGet`。
  每条展开都保留通用路径，守卫失败就跳到同函数里的通用路径。
- 优化：GVN、LICM（含守卫上提）、守卫消除、边界检查消除、分配下沉/标量替换、写屏障消除、内联（与 MIR 往返，有界）。
- 发射：
  - C：每个 LIR 函数一个 C 函数，块就是标签，SSA 值就是局部变量；
  - dev：Cranelift。

## 5. 测试与判定

- tests/ 语料：对每个程序比较 `tsn build --v2` 与 Node 的输出。v2 通过数就是进度。
- MIR 解释器（`tsn mir-run`）：参考语义，对 LIR 优化做差分测试。
- 性能：bench/ 和 libs 的 v2/v1 对比，用 perf gate 的同一套脚本。

## 6. 初始骨架模块

1. `src/mir.rs` 的类型定义，加 MIR 打印器。
2. 一个能编 `tests/cases` 里最简单程序（数字、字符串、函数、if/循环、console.log）的竖切：HIR → MIR → LIR → C，加上 `rt/` 最小运行时（TsnV、TsnObj/TsnHC、字符串、console.log）。
3. 竖切跑通之后，按语法种类和运行时模块开并行车道。

## 7. 第 0 阶段测量结果（12-07 09:10–09:40，v1 编译器上的开关，perf gate 33 项，与同轮基线比）

| 配置 | 几何平均 | 最差 |
|---|---|---|
| HDR：每个结构体加 8 字节 shape 头 | **1.002** | jsonc-parser 1.16, quicksort 1.06 |
| NOVAL：所有对象按指针存（无按值结构体，无标量替换） | 1.032 | alloc 1.55, mapfilter 1.35, jsonc-parser 1.23 |
| NOVAL+HDR（≈ v2 对象模型、未做标量替换） | **1.024** | alloc 1.47, mapfilter 1.40, jsonc-parser 1.23 |

结论：统一对象模型本身的代价很小；退步集中在“短命小对象”基准上，正是逃逸分析/标量替换要收回的部分。**标量替换因此是 v2 的必需优化**，alloc、mapfilter、jsonc-parser 是它的验收基准。

## 8. 框架级决定（2026-12-07）

1. **异常**：MIR 里每条可能抛出的指令带 `exc` 边。LIR/C 用“待处理异常标志”：可能抛出的调用返回后检查一个线程全局标志，置位就沿 exc 边跳转，不用 setjmp/longjmp（SSA 值跨 try 不必落内存，gcc 照常优化）。throws 摘要分析证明不抛的调用不加检查。`throw` = 置标志 + 跳到 exc 边或返回。
2. **字符串**：V8 式双编码，单字节（Latin-1）和双字节（UTF-16）两种；长度、下标、比较一律按 UTF-16 码元。拼接用 rope（延迟展平）。属性名全部驻留（interned），键比较是指针比较。切片里的 UTF-8 字节实现是临时的。
3. **数字**：通用值里的数字是 double；int32 只出现在 LIR（范围分析证明之后）。对象槽在 v2 第一版里都是通用值，按槽的存储种类（f64/int32/指针）拆箱是 shape 的扩展，在分析车道里做。
4. **GC**（12-07 11:45 修订，原为“精确扫描 + nursery 拷贝”）：**栈保守、堆精确**（JavaScriptCore / Whippet-Immix 的做法）。
   - 根：保守扫描机器栈和寄存器；一个字只要是合法的 NaN-box 指针值或指向堆内（含对象内部）的裸指针就算引用，靠对象起始位图把地址映射到对象。被栈引用的对象本轮**钉住不搬**。
   - 堆：按 hc/kind 的布局精确追踪，可以搬。**`v0.3.0`（2026-12-13）已在此基础上引入独立的 Bartlett 页切分半复制新生代（4 KiB 页粒度，1 MiB 起步、动态自适应最高 64 MiB 活跃预算）+ 致密顺序老年代晋升**：被保守栈/寄存器引用的新生代页原地钉住，未钉住存活对象致密拷入 Immix 式老年代块，写屏障/卡表沿用；验证单测见 `tests/v2/rt/gc_03_bartlett_pin.c` 与 `gc_04_idle_slice_detach.c`。
   - 为什么改：精确根要求每个运行时原生函数（v2lib 已 6 千行，v2node/v2npm 还会更多）对每个跨分配调用的裸指针做登记，漏一个就是偶发崩溃；编译出的代码每次调用还要付 shadow stack 的代价。保守栈把这两样都去掉，C 后端也因此能把值留在寄存器里。
   - 原生 C 的约定：局部变量里的 GC 指针随便放；存进 malloc 内存的 GC 指针 GC 看不见——这种表要么本身是 GC 分配的、有 kind 的块，要么登记追踪回调；全局根登记一次。
   - 切片用 malloc 不回收（暂时）。
5. **内建库**：能用 TS 写的都用 TS 写（lib/，由 v2 自己编译），只有原语用 C（rt）。v1 的 lib/node 实现在 v2 覆盖足够语法后直接复用。
6. **测试**：tests/ 语料对 v2 的通过数是总进度指标；tests/v2 是 v2 自己的回归集。

## 9. 驱动与错误收集（2026-12-07）

- 已做：`src/units.rs`。MIR 按模块并行；LIR + C 按函数并行（rayon），每个函数的 C 是 `emit_c::Unit`，只依赖它自己的 LIR（函数名常量 `nm_<hex>`、字符串常量 `s_/k_` 都由 `link` 统一定义），所以可以单独缓存。磁盘缓存：`$TSN_V2_CACHE/<key>`，key = 编译器可执行文件哈希 + 函数完整 MIR；`tools/v2-try.sh` 每个用例都会第二次全走缓存构建并比较 C 文本是否一字不差。
- 规则（各 lane 必须遵守）：`emit_unit` 不得读取全局或线程局部状态；需要别的函数的信息，就在 `link` 里按内容寻址的名字定义，在单元里只按名字引用。
- 下一步：HIR 按模块缓存（key = 本模块文本 + 传递依赖的接口哈希），命中时不问检查器；C 按单元分片并行跑 gcc；调用图 SCC 摘要（opt lane 做分析时接入）。

### 9.1 一次报全（`TSN_V2_COLLECT=1`，src/collect.rs）
- 默认遇到第一个不支持的构造就停。收集模式下，恢复点是**语句**（模块顶层、`stmt_list`、提升的函数声明）和 **import**（`module_order`）：记下 `文件:行:列: v2: 原因`，丢掉该语句继续。
- 结束时打印全部位置（排序去重）和按原因的统计，退出码 1；只要记录过任何一处就不出 C。
- 新增的降级代码不需要做任何事：照常用 `self.err(...)` 返回 Err 即可，恢复由上面三处统一处理。不要自己另加恢复点。
- `TSN_V2_COLLECT=through`（测量用）：报告之后，后续各阶段（MIR、预测、LIR、C、link）仍在已降级的部分上照跑（被拒的语句已丢掉），用来计时、找后续阶段的第一个拦路问题；构建照样失败、不写 `TSN_OUT`。只有设了 `$TSN_V2_PARTIAL_C` 时才把这份残缺的 C 写到那里（只用于测 C 编译器的时间，绝不运行）。`TSN_PROF=1` 打印各阶段用时和内存（HIR 里每个慢/大模块一行）。

- 内建 API 缺口普查（`src/gaps.rs`）：collect 模式另打一张表“missing built-in members”（名字 × 次数 × 首个位置），不算拒绝、不丢语句。统计程序自己的文件里：对内建模块（命名空间 / 默认导入、`require()` 结果、`fs.promises` → fs/promises）的成员读取，命名导入和解构 require，以及库实现的全局（GLOBALS：`process.x`、`Buffer.x`）的静态成员，凡是 lib/node 没有的都列出。只有 @types/node 把它声明为值的才算；纯类型导入和 `process.browser` 这类特性探测不算。默认导出的类型列不出成员的模块（`any`、带索引签名，例如 zlib 的 `Record`）不做判断。
- 模块顺序与全局提供者（`src/compile.rs` `module_order_roots`，`src/nodelib.rs` `global_reads`）：定义某个全局的内建模块，算作所有在模块初始化时读这个全局的内建模块的依赖（等于一条 import 边）。在函数体或实例字段里的读取是惰性的，不加边。整个程序只做一次模块顺序计算，根依次是：用到的全局的提供者、CommonJS 文件 require 的内建模块、入口。如果一个提供者在初始化时读的全局，其提供者（传递地）又依赖它，就是构建错误，并报出这个环（"v2: module init cycle: …"）。

### 9.2 C 输出分片与运行时单元（2026-12-07；起因：`pi` 单文件模式生成 269 MB C 文件、38,833 个函数）

1. **翻译单元 = 源模块**；单个模块的 C 超过约 4 MB 时按“函数内容寻址名的稳定哈希”分成 2^n 份（改一个函数只重出一份）。文件名与内容无关（模块 id + 份号），写之前比较内容，没变就不动文件；构建只编变了的单元（-j 并行），最后链接。
2. **没有“包含一切”的程序级头文件**（它一变所有单元都得重编）：每个单元只声明自己引用到的东西（别的单元函数的 extern 原型、按内容寻址命名的 hc/常量符号）。多个单元都需要的内容寻址常量/hc，用内容相同的弱定义或单独的“池”单元——以“改一个函数只重编一个单元”为准。
3. **运行时是一个单独的单元**（rt/tsn2_rt.c，定义 TSN2_RT_IMPL）。rt/tsn2*.h 里的函数 `static` → `TSN2_FN`，文件级状态 `static T x` → `TSN2_VAR`：普通单元里 TSN2_FN = `inline`（C99 内联定义：可被内联，不单独出码），TSN2_VAR = `extern` 声明；运行时单元里 TSN2_FN = `extern inline`（出唯一的外部定义），TSN2_VAR 定义变量。真正的热路径小函数（标签判断、tsn2_num、IC 快路径、分配快路径）保持 `static inline`。`__attribute__((constructor))` 登记只在 TSN2_RT_IMPL 下。单文件模式继续可用（一个单元同时定义 TSN2_RT_IMPL）。
4. 之后的规则：rt 头文件里不得新增文件级 `static` 状态（v2-try 检查）。
### 9.3 分片发射（9.2 的实现）（`TSN_V2_SPLIT=<dir>`，`src/emit_c_split.rs`）
- 每个源模块一个 C 文件 `<文件名>_<路径哈希>.c`；某模块的 C 超过 4 MB 时按函数 id 的哈希分成 2^n 份（`…_<k>.c`）。文件名只取决于路径（和这一档大小），与顺序、内容无关。另有 `main.c`（`main`：调用各单元的 `ti_<名>()`，再按顺序跑模块 init）和生成的 `Makefile`（`make -C <dir> -j RT=<rt> CFLAGS=…` → `prog`；运行时 rt/tsn2_rt.c 编一次，`-DTSN2_MULTI`，见 rt/tsn2_linkage.h）。
- 没有全程序共享头：每个单元只声明它的文本用到的名字（扫描 `f_/e_/c_/fo_/nm_/ct_/cap_/ln_/g_` + 16 位十六进制）。函数入口外部链接（单元文本里写 `TSN2_UFN`：单文件时是 `static`，分片时为空）；`fo_/nm_/ct_` 由函数所在单元定义，模块变量 `g_` 由它的模块的单元定义，别处 `extern`；`ln_/cap_` 是枚举常量，用到处重复。
- 内容寻址常量（字符串 `s_/k_`、隐藏类 `hcl_`）：**弱定义**，每个用到它的单元各定义一次（链接器留一个），各单元的 `ti_` 只设还没设的（`if (!k_…)`）。选弱定义不选常量池单元：给一个函数加个字符串或 shape，只改它自己的单元；池单元会在每次这种编辑时都变、都重编。`lt_` 行文本保持 `static`。
- 文件只在文本变了时写，过期的生成文件删掉；所以改一个函数体 = 一个单元重编 + 重链接（改了签名/`length` 的函数，声明它的单元也会变——那是真依赖）。`main.c` 只在单元集合或模块集合变化时变。
- 测试：`SPLIT=1 tools/v2-try.sh`。

## 10. 静态优先：体积、内存与模块初始化（2026-12-08；定位是“纯编译期 + 少数动态特性”，不走解释器/分层，允许在模块导入等处有文档化且可关闭的小幅语义调整）

### 10.0 起因的早期基线测量（`pi` cli，优化前初始分片构建）
- 可执行文件 603 MB（去调试信息 305 MB；node 本体 125 MB）；`--version` 常驻内存 252 MB（Node 174 MB）。
- .text 172 MB = 程序 109 MB（53,700 个函数；全套 42 个端到端用例里 88% 的函数、78% 的字节从未执行）+ 运行时函数的每单元副本 30 MB + 每文件 `ti_` 常量/形状初始化 30 MB。
- 内存：GC 堆活对象 3.7 MB（其余是 16 MiB 新生代里没回收的垃圾）；隐藏类 13.8 MB（3.4 万个，键数组沿转换链逐级复制）；重定位写脏 19.6 MB；可执行文件常驻 140 MB（1,598 个模块初始化函数散在 2,423 个单元里）。
- 模块顶层：纯定义 1,365、只动自己状态 895、有外部可见副作用 142（多为 lib 自己的启动代码）。

### 10.1 原则（硬约束，和 §0.1 同级）
1. **代价正比于程序能到达的东西**：到达不了的函数、对象、形状、字符串不占文件、不占内存、不花启动时间。
2. **编译期能做的不留到启动**：启动时执行的代码只有“有外部可见副作用的模块顶层”和入口。常量、形状、函数对象、类在编译期摆好。
3. **运行时只有一份**；单元里只允许一张短的、有剖析依据的内联清单（§9.2 的补充）。
4. **零启动重定位**：默认非 PIE 链接（`TSN_V2_PIE=1` 换回）；表里能用下标/偏移的不用指针。
5. 不引入解释器、字节码或运行期编译。动态的少数点走共享的外联运行时例程；循环内才展开快路径。
6. 所有机制对任何程序一视同仁（§0 不变式 5）；每条语义偏离写在 10.4，有开关回到严格 Node 行为；绝不悄悄算错。

### 10.2 静态模块：顶层在编译期求值（不改语义）
- **求值器**（src/modeval.rs，作用在模块初始化函数的 MIR 上，带一个编译期堆）。可求值的操作只有语义平凡的那些：创建函数对象（无捕获，或只捕获模块级绑定的 cell）、类定义（原型对象、方法、常量初始值的静态成员；`extends` 的基类必须是静态模块里的类或 lib 的内建类）、由可求值值组成的对象/数组字面量、已有常量折叠器能折的表达式、读静态模块的导出绑定、写自己的绑定、`export`/再导出。遇到任何别的操作（调用、`new`、读非静态模块的绑定值、getter/setter 定义之外的 defineProperty、可能抛出的操作）→ 该模块**整体**不是静态模块（第一版不做前缀求值）。
- 求值器不得自己实现语义：字面量的形状用和运行时同一个内容寻址的 hc 计算（§1.3、不变式 2）；它不会的就放弃，放弃永远正确。
- **产物**：模块的堆映像作为静态数据发射——对象、数组、函数对象、cell 进 `.data`（JS 对象可变，别人可以给导出对象加属性），字符串、hc、函数描述进 `.rodata`。静态对象是 GC 的“永久老对象”：永不回收、不在堆里；写屏障照常把被写的静态对象记进卡表/记忆集（静态区按页有卡），所以静态对象指向堆对象是安全的。静态 hc 在编译期挂好转换表，运行时从根转换能找到同一个 hc。
- 静态模块没有初始化函数，不参与初始化顺序；它的绑定没有 TDZ（函数/类声明提升之外的 `const` 在 Node 里有 TDZ，但静态模块的顶层不调用任何东西，没有代码能在它“执行前”读到这些绑定——循环导入里别的模块的顶层除外：**读静态模块绑定的那个模块如果在 Node 顺序里先于它执行，Node 会抛 TDZ 错误，我们给出值**。这是 10.4 的偏离 D1，只把报错变成可用，不改变任何成功程序的行为）。
- **增量/并行**：求值按模块做，输入是本模块 MIR + 所导入模块的“静态摘要”（是否静态、各导出绑定的静态值身份），摘要进单元指纹（§0.1）。
- **裁剪**：静态映像里从入口代码和非静态模块到达不了的对象不发射（和 §3.5 的函数裁剪共用可达性：属性名封闭世界）。

### 10.3 常量、形状、运行时、布局（不改语义）
- 字符串常量：只读的静态字符串对象（头 + 预计算哈希 + 字节），内部化表在链接期合成（全程序常量的静态哈希表），启动零代码。
- 字面量形状的 hc：静态模块用到的按 10.2 静态发射；其余在创建点首次执行时建（每点一个缓存指针）。hc 的键存储沿转换链共享（一条链一份键数组，各 hc 只记长度），不逐级复制。
- 新生代初始 1 MiB，按分配/存活率自适应增长到 16 MiB。
- 模块初始化函数集中放一个节（`.text.tsn2_init`）；求解器证明从不调用的函数不发函数体（§3.5）。

### 10.4 非静态模块：首次使用时初始化（语义调整，默认开；`TSN_V2_MODULE_INIT=strict` 回到 Node 顺序）
- **谁被推迟**：非静态模块里，效果分析（求解器的函数效果摘要）证明其顶层“只写自己新分配的对象和自己的绑定、只调用同样性质的函数”的模块。分析不出来的（未知被调、写全局对象/别的模块的对象/原型、`process.on` 之类的注册、I/O）**照 Node 顺序在启动时执行**——保守的一侧就是 Node 行为。
- **总是启动时执行**：入口模块；只为副作用导入的（`import "x"`）；含顶层 await 的模块及其异步依赖；lib 里安装全局的启动模块（它们本来就判为有外部副作用；后续把它们改成静态定义是 lib 的工作，不是特例）。
- **机制**：每个被推迟的模块一个状态字（未开始/进行中/完成/出错）。别的模块对它的导出绑定的每次访问（读、直接调用）前检查状态，未开始则先初始化它（它的被推迟依赖按需递归）。检查按支配关系消除：同一函数内被同一模块的检查支配的访问不再检查；模块 A 的顶层和 A 的函数里对 B 的访问，如果 A 的初始化函数开头已经确保过 B，则都不检查（A 的函数只能在 A 初始化之后被外界拿到——函数声明提升出去的直接调用除外，那里保留检查）。
- **循环**：状态“进行中”时再次进入直接返回，看到部分初始化的绑定（和 ESM 循环导入同一语义，TDZ 检查照旧）。
- **出错**：初始化抛出 → 状态记为出错并保存错误，本次和以后每次访问重新抛出同一个错误对象（同 ESM 规范对求值失败模块的规定）。
- **可观察的偏离（只有这些，写进 docs/deviations.md）**：D1（10.2）循环导入里对静态模块绑定的 TDZ 报错消失；D2 被推迟模块的顶层如果**读**外部可变状态（时间、被别的模块改过的全局），读到的是首次使用时刻的值；D3 被推迟模块顶层抛的错在首次使用处抛出，从未使用则不抛；D4 从未使用的被推迟模块不执行。副作用的**写**不在偏离里——会写外部状态的模块不被推迟。
- CommonJS 的 `require()` 本来就是调用处求值，不变。动态 `import()` 不变。

### 10.5 判定与门槛
- 语料在 `strict` 下与 Node 逐字节一致仍是正确性的唯一标准（通过名单不变）。默认模式（lazy）再跑一遍：与 strict 输出不同的程序必须逐个归到 D1–D4 并登记在 tests/v2-lazy-diff.txt（带偏离编号），否则是 bug。队列门槛两种模式都跑（lazy 抽样）。
- 每次合入报这张表（pi cli，-O2）：文件大小（总/去调试）、.text、`--version` 与一轮交互后的常驻内存（总/私有脏页）、`--version` 启动时间、启动时执行的模块数、静态模块数。基线见 10.0。目标参照同等规模的 Go 程序（几十 MB 量级的文件和内存），阶段数字以实测为准，不预先承诺。

## 11. 入口契约：把“推断出的事实”换成“入口处保证的契约”（2026-12-09）

### 11.0 为什么（事实）

- 库表（40 行，master b619445db）：37 行慢于 Node，v2/Node 几何平均 1.54。逐库手改生成代码（25 个库）最好只把 3.5 倍降到 2.5 倍：局部修补追不平，差距是结构性的。
- 结构性原因：v2 的事实全部来自一个对 JS 全部动态性保持正确的全程序求解器。一个对象流进一处未建模的代码，它的整条原型链就逃逸，类的每个方法的 `this` 和参数都流入 Top（predict.rs `G::escape` → `fn_esc` → `Param(f,i)`/`This(f)`）。lru-cache 102 个函数逃逸 89 个，minisearch 115 个里 93 个。结果：字段读 86% 由访问点缓存回答；`this.m()` 不是已证明的直接调用，于是不内联；构造函数从不内联，类实例从不标量替换。
- JIT 没有这个问题：它的信息是每个点自己观察到的，一处未知不会污染别处。我们没有运行时观察，但有两样 JIT 没有的东西：**封闭世界**（整个程序的源码）和 **TS 声明**。§3.6 试过“类型作为事实”，只做了基本类型、检查放在每个读取点、不改变逃逸规则，所以只得 2–3%；它自己的统计指出 Top 接收者的大头是类的 `this`、内建对象（数组、类型数组、字符串）和 lib，这三样 §3.6 都没碰。
- 已有的基础：每个函数已经有两个 C 入口——通用入口 `e_`（`TsnCode2`，装箱参数，函数值调用走它）和直接入口 `f_`（定参、可带标量类型，已知目标的调用走它）（emit_c.rs:202–290）。缺的只是：通用入口不检查任何东西，所以求解器只能让 Top 流进函数体。

### 11.1 原则

1. **契约在入口保证，函数体内不再检查。** 一个函数的直接入口 `f_` 带一份契约（`this` 和各参数必须满足什么）。函数体按契约编译：字段按常量槽直取，方法按已知目标直接调用并可内联。
2. **谁调用谁负责。** 调用点要么已经证明实参满足契约（求解器事实，或来自另一份契约），直接调 `f_`；要么调带检查的入口。通用入口 `e_` 永远是带检查的：查一次，通过就进同一个 `f_`。
3. **逃逸只让函数“可能从 `e_` 进来”，不再让 Top 流进 `Param/This`。** 这是对求解器唯一的规则改动，也是全部收益的来源：一处未知的代价从“整个类退化”变成“入口多一次检查”。
4. **不符合契约时回退到通用路径（或可选报错）**（后来修订为回退到通用函数体 `on_fail_generic`，保持完整 JS 语义；`TSN_V2_CONTRACT_FAIL=throw` 保留抛 TypeError 模式）。Debug 模式（§3.6）报得更早更细；Release 只在入口和 11.3 的写入点查。没有未定义行为：检查都在，只是从“每次使用”挪到“每次进入”。
5. **契约只来自可信的声明**：被编译的 TS 源码里写出的类型（类、基本类型、内建对象类型），以及 lib（我们自己的库，类型就是事实）。`.d.ts`、`as`、`x!`、any/unknown、`.js` 文件不产生契约（沿用 §3.6 的排除表）；来自它们的值在流进有契约的入口时被检查。接口/对象类型（结构类型）不产生布局契约（一次比较查不了），仍走求解器事实 + 内联缓存，见 11.5。

### 11.2 契约的种类和检查代价

| 声明 | 契约 | 入口检查 | 函数体得到什么 |
|---|---|---|---|
| 类 `C` 的方法里的 `this`；参数 `p: C` | 是 `C` 或其子类的实例，且未进字典模式 | 一次：`hc->layout[depth(C)] == &layout_C`（Cohen 显示表，一次取数一次比较） | `C` 声明的字段在常量槽；`C` 的方法按类层次分析（CHA）解析 |
| `number` / `boolean` / `string` / `bigint`（及与 null/undefined 的并） | 值的标签 | 标签测试（已有：`TSN2_UNBOX_*`、AGO 提示检查） | 标量进寄存器，字符串操作不再查类型 |
| `T[]`、`Uint8Array` 等类型数组、`Map`/`Set`、`RegExp`、`Date` | 内建种类（`hc->kind`），类型数组含元素宽度 | 一次：`kind` 比较 | 内建方法直接调用（不查原型链，前提见 11.4）；类型数组的数据指针和长度可在循环外取 |
| 函数类型、接口、对象类型、联合、泛型参数 | 无 | 无 | 同今天（求解器事实，否则 IC） |

- 布局（2026-12-09）：类实例的隐藏类带一条“布局链”（基类在前）。契约内的键 = **构造链的初始化前缀**：字段初始化式，加上构造函数里在 `this` 被观察到（传出、调方法）之前的直线 `this.k = …`，基类在前；`useDefineForClassFields` 语义下没有初始化式的声明字段按规范本来就在构造时按声明顺序定义，也算在内。这不改变任何键顺序。分配时直接用前缀完成后的最终隐藏类（前缀内 `this` 不可见），内联容量 ≥ 布局长度，布局槽不会溢出到外部数组；之后动态加的键排在后面。前缀之后才赋值的字段不在契约里（照旧）。
- 破坏布局的操作必须内存安全：`delete` 布局内的键 → 槽保留并写成 undefined，对象迁到不满足契约的隐藏类（正在运行的函数体按常量槽读到 undefined，与 JS 一致；下次进入报错）。把布局键改成访问器、换原型由 11.4 的写路径把关。`Object.freeze` 之后按常量槽写会绕过冻结检查：先计数，有程序碰到再定。
- 检查位置分两步：**1a**（原型）在函数体顶部查一次、按 (hc, 原型版本) 缓存，另出一个“已查过”的入口 `t_` 给接收者就是调用者自己 `this` 的调用；**1b** 求解器引入类族值后，检查退到 `e_` 和无法证明的调用点（11.1 的目标形态），同时加参数契约 `p: C`。
- 字段的存储种类由声明决定：`x: number` 是 f64 槽，对象类型是指针或 V 槽。**写入点负责**：从可信类型的值写入免检；通用写路径（`tsn2_set`、按未知键写）本来就按槽的存储种类分支，种类不符时报错而不是换隐藏类。未初始化的 `number` 字段读出 NaN 而不是 undefined（只有类型说谎的程序看得到；Debug 模式报）。

### 11.3 调用

- `this.m()`、`p.m()`（接收者有类契约）：CHA 在封闭世界里给出目标。唯一目标 → 直接调 `f_`，可内联；子类有覆盖 → 目标少（≤4）时按布局链分支，否则经 `layout->vtable[i]` 间接调用（一次取数，不是 IC）。
- 接收者静态类型是 `C` 但没有契约在手（值来自 any、.d.ts、容器元素）：调用点自己做 11.2 的类检查，然后同上。这替换今天的 `ProtoDirect`（先按名字取方法再比较代码指针）。
- 构造：`new C(a)` 目标已知 → 构造函数可以内联（今天禁止）→ 短命实例可标量替换（colord、date-fns 这类“链式 new”）。这是第二步（11.7）。
- 函数值（回调、闭包）：没有类契约可用，仍靠求解器；但被调函数自己的参数契约仍在 `e_` 处查一次，所以“回调逃逸”不再把回调体变成全 Top。

### 11.4 封闭世界里什么会破坏契约，怎么处理

契约假设：类的方法不被替换，实例上不出现遮蔽方法的自有属性，内建原型的方法不被替换。程序可以破坏它们：`C.prototype.m = f`、`obj.m = f`、`Object.defineProperty`、`Object.setPrototypeOf`、按未知键写。

- **静态扫描**（HIR，一次）：源码里出现对某个类的方法名的赋值（接收者静态类型可能是该类、其原型或 any 且键是该名字的字面量）→ 这个方法标为“可变”，对它的调用回到今天的路径。只影响这个方法。
- **运行时写路径把关**：通用写路径（未知键写、defineProperty、setPrototypeOf）本来就慢；它在目标是“类原型 / 带布局链的实例 / 内建原型”且键是已被去虚化的方法名时**响亮报错**（“这个程序在运行时替换了编译期定死的方法 C.m；在 tsconfig 的 tsn 选项里把 C 标为 dynamic”），而不是悄悄改。被标 dynamic 的类不产生契约。
- 理由：定位是“纯编译期 + 少数动态特性，允许小幅、明确的语义调整”。替换已声明类的方法属于应当显式声明的动态特性。内建原型同理（polyfill 式的补丁在启动时、按字面量键写：静态扫描能看到，对应方法标可变）。
- 兼容性门槛：`pi`、生产环境 Node.js 守护进程和全量回归语料里触发这个报错的程序数必须为 0（靠静态扫描 + 白名单）。
- **内建原型 / 内建全局对象的封闭世界（语义调整，`TSN_V2_OPT=ckeys`，默认关；2026-12-09）**：编译器假设
  (1) 计算键读取 `o[k]` / `o[k](...)`（k 不是字面量）读不到内建原型、全局对象、定义类内建（Object.defineProperty / defineProperties /
  assign / setPrototypeOf、Reflect.defineProperty / set / setPrototypeOf、`__defineGetter__` / `__defineSetter__`）和取原型类内建
  （getPrototypeOf、getOwnPropertyDescriptor(s)、`__lookupGetter__` / `__lookupSetter__`）；(2) 计算键写入 `o[k] = v`
  写不到内建全局对象（程序开始时全局对象的数据属性值、运行时模块定义的全局：Math、JSON、Reflect、console、构造器……）。运行时给它们打标记
  （TSN2_HC_BUILTIN / TSN2_HC_GBUILTIN），通用计算键读 / 写路径上碰到带标记的对象就报错终止（退出码 70，信息要求用
  `TSN_V2_OPT=-closed` 构建；`TSN2_CLOSED_COUNT=1` 只计数）。检查只在用户模块运行时开（运行时自己的模块初始化期间关）。字面量键照旧由静态分析
  （predict_inh.rs）处理。实现：rt/tsn2_closed.h、predict_inh.rs `proto_free` / `gval_write` / `cw_key`。不带 ckeys 时只有可靠部分（`closed`）。
- **内建对象运行时封存（语义调整，`TSN_V2_OPT=seal`，随 `closed` 默认开；2026-12-09）**：内建原型（TSN2_HC_BUILTIN）、
  内建构造器和内建全局对象（程序第一个模块开始时全局对象数据属性的值，以及运行时模块用 defineGlobal* 定义的全局；`process`、`console`
  除外，TSN2_HC_GBUILTIN）在程序模块运行期间**不可写**：赋值、defineProperty / defineProperties、delete、setPrototypeOf、作为
  Object.assign 的目标（以及 Reflect.set / defineProperty、`__defineGetter__` 等，都走同一批通用写路径）碰到它们就报错终止（退出码 70：
  “tsn's closed world does not allow changing property k of built-in object X at run time; build with TSN_V2_OPT=-closed if that is
  needed”；`TSN2_CLOSED_COUNT=1` 改为在退出时列出每个 (对象, 键, 写法)）。读永远允许（包括计算键读 `prototype`、读出定义类内建再调用：
  写在写的那一刻被拦）。出口：(1) 例外表——编译期收集的字面量补丁 `X.prototype.k = …`、`X.k = …`（含 `X.k ??= …`）、
  `Object.defineProperty(X.prototype, "k", …)` / `defineProperties(X.prototype, {k: …})`（Reflect 同），X 是全局名：这些 (对象, 键) 运行时可写，
  求解器不再假设这些键的事实；(2) 固定白名单：Error.stackTraceLimit / prepareStackTrace、RegExp 旧静态属性、Symbol.* polyfill
  （src/predict_seal.rs WHITELIST，与 tsn2_closed.h 同表）。代价：只有通用写路径（set 的慢路径、加键、defineOwn、delete、
  setPrototypeOf）看对象头里的一个标志位；IC 填充拒绝带标志的类，所以编译出的 IC 命中路径碰不到内建对象。运行时模块自己的初始化期间不查。
  求解器：`seal` 下 NK::Inh 只记录例外表 / 白名单键的事实（和 INH_GLOBAL：全局对象本身不封存），INH_ALL / INH_LEAK / INH_PROTO /
  INH_GVAL / INH_GALL 等推断不再生效，内建原型的事实在所有库里成立；`-seal`（或 `-closed`）回到旧的全程序推断。实现：rt/tsn2_closed.h
  `tsn2_seal_write` / `tsn2_seal_start`、tsn2_obj.h `TSN2_SEAL_CHK`、src/predict_seal.rs。

### 11.5 没有契约的部分（接口、对象字面量、.js、any）

- 求解器照旧给事实；给不出时走 IC。要求只有一个：**IC 的命中路径内联且足够小**（比较隐藏类 + 取槽），与 JIT 的单态路径同价。这是 v2slot / v2pi 已经在做的事，不属于本节，但本节的收益会让它的占比变小。
- 以后可加（不在第一步）：对没有声明类型的函数，用“已知调用者推出的签名”当推测契约，`e_` 检查不过时落到一份全 Top 的通用副本。只对逃逸且热的函数做，体积可控。

### 11.6 对求解器和 IR 的改动（接口；实现归各车道）

- HIR：函数带 `Contract { this: Option<ClassId>, params: Vec<ParamContract> }`，由 hir_types.rs 从声明生成（那里已经是唯一读 TS 检查器的地方）。lib 的函数同样生成。
- predict：`escape` 一个闭包时，对有契约的 `This/Param` 流入“契约值”（`AV::class_family(C)` / 标量 / 内建种类）而不是 Top；无契约的参数照旧 Top。类族值上的 `Get/Set/CallMethod` 按 11.2/11.3 解析。
- MIR：新操作 `ContractChk(v, contract) → v'`，只出现在 `e_` 的序言和 11.3 的“没有契约在手”的调用点；求解器能证明的由 `drop_proven` 删除（沿用 §3.6 的机制）。
- LIR/发射：`InstGet{proven:true}`（常量槽直取）现在也用于契约保证的接收者；`e_` 序言发检查；类的布局链、vtable 作为静态数据发出（和 §10.3 的静态形状一致）。
- 开关：`TSN_V2_CONTRACT=off|on|count`，默认 off 直到 11.8 的门槛过；`count` 只统计每个入口检查的执行次数和失败次数。

### 11.7 次序

1. `this` 契约 + 声明字段的固定槽 + CHA 直接调用和内联（类）。目标库：lru-cache、htmlparser2、yaml、colord、p-queue。
2. 构造函数内联 + 类实例标量替换。目标：colord、date-fns、superstruct、分配占比高的库。
3. 内建种类契约（数组、类型数组、字符串、Map）+ lib 全量契约。目标：noble-*、fuse.js、entities、minisearch；pi 里 41% 的 Top 接收者在 lib。
4. 推测契约（11.5）。

### 11.8 判定（先原型后铺开）

- 第 1 步先在一个开关后面做完，报：lru-cache、htmlparser2、yaml、colord、valibot 的前后时间，库表几何平均，pi 的 .text 和 e2e，入口检查的执行次数（`count`），语料里触发 11.4 报错的程序数。
- 采用条件：库表几何平均改善 ≥ 10% 或目标五库平均 ≥ 25%，pi .text 不增，语料无回归。达不到就写清楚为什么（哪一层吃掉了收益）并回到 v2gap 的分层数据重排次序。
- 同时进行的分层开销测量（`tools/v2-gap.sh`）：两边按成本类别拆分 + 手写理想静态代码的地板。如果数据显示差距主要不在属性/调用而在分配或运行时基本件，本节第 2、3 步和运行时工作的先后要调整。

### 11.9 测量之后的修订（2026-12-09；28 个库，按同一规则归类）

三个事实，决定了路线分两段：

1. **我们生成的代码本身不慢，慢在出线的运行时调用。** v2 程序函数自身代码（含 gcc 内联的助手）6766 ms，Node 的 JIT 码 8064 ms；v2 出线运行时 29542 ms，Node 的 builtins + C++ 16741 ms。出线运行时降到 Node 的量级，几何平均就是 1.003。
2. **JS 引擎的那几层（装箱值、隐藏类、函数对象调用、堆字符串、通用 Map）即使做到最好，也只到 Node 的量级。** 手写地板（表 4）：lru-cache 理想静态 C 84 ms，把 v2 的各层“按好的内联实现”全加回去是 290 ms，Node 413，v2 839；htmlparser2 是 77 / 376 / 423 / 1794。单层代价：隐藏类 1.4–2.7 倍，装箱 1.7 倍，调用 1.1–1.8 倍，Map 1.5 倍，分配 1.05–1.5 倍，字符串 1.1–1.4 倍。
3. **理想静态代码比 Node 快约 5 倍。** 所以“快过 Bun”在原理上有很大余量，但只有**去掉层**才拿得到，把层执行得更好只能打平。

因此：

- **A 段：打平（每层的快路径内联，出线只留慢路径）。** 不改架构，统一用 `tools/v2-gap.sh` 的类别毫秒和库表几何平均评估：
  - 元素/length、Map/Set/Array、字符串、Object.assign 与字面量拷键 → v2rt；
  - 数字/类型检查（通用 `+`、typeof、`===`、ToInt32、比较、ToBoolean；`tsn2_pend` 检查）→ v2opt；
  - 分配（2368 对 154 ms）与回收（3697 对 1730 ms）→ v2gc2；
  - 接口/字面量接收者的访问点缓存内联与冷热分离（体积预算）→ v2pi。
  A 段的终点：几何平均 v2/Node ≤ 1.0（v2/Bun 约 1.25）。
- **B 段：超过（在契约覆盖的区域里去掉层）。** 就是本节 11.1–11.7，按地板表逐层对应：
  - 隐藏类层 → 类布局契约（第 1 步，原型已得 htmlparser2 −26%）；
  - 调用层 → CHA 直接调用、内联、`t_` 入口（第 1 步）；构造内联 + 标量替换（第 2 步）；
  - 装箱层 → 声明字段的存储种类、标量参数与返回值契约；**新增**：声明为 `number` 的接口字段/数组元素读出后查一次标签即进寄存器（§3.6 的 `on` 模式只用于选择表示）——数字时间的 78% 在 IR 不知道表示的局部量上，而它们在源码里都声明为 number；先由 v2opt 在今天的 master 上重量一次（12-08 只得 2–3% 是在别的开销大得多时量的）；
  - Map 层 → **新增第 3b 步**：`Map<number, V>` / `Map<string, V>` / `Set<number>` 按声明的键类型选专门实现（整数键开放寻址、字符串键用已驻留指针），契约在构造点和入口；
  - 字符串层 → 单字节（Latin-1）扁平串 + 切片视图（运行时已有部分，归 v2rt）；
  - 接口/对象字面量接收者（属性时间的 54%，第 1、3 步都不覆盖）→ **第 4 步提前**：推测契约——求解器在封闭世界里给出流入该参数的形状集合，单一形状时入口比较一次隐藏类、函数体常量槽直取，不符落到通用副本；只对热函数做（体积）。全局键着色（同名键在所有形状里占同一槽，接口访问零检查）作为备选记录在案，等第 4 步的数字再评估。
- 覆盖面的实测（14 个库，属性类 6955 ms）：第 1 步 915 ms（13%）+ 字段类型 190 ms；第 3 步 2106 ms（30%，其中 minisearch 1126）；其余 54% 靠第 4 步。数字类 2307 ms：第 1、3 步和标量参数共约 520 ms，其余要靠上面“声明为 number 的读出点”。
- 采用条件不变（11.8）。两段并行：A 段由现有四条车道做，B 段第 1 步由 v2slot 做；A 段每小时报几何平均，目标是先过 1.0。

### 11.10 第 4 步细化：接口和对象字面量类型的接收者（2026-12-09；占属性访问时间的 54%）

先说结论：这部分**大多数只能做到和 JIT 打平**，少数能超过；不要指望它像类那样去掉一整层。理由：对一个只被访问一两次的接口类型参数，“入口查一次形状”和“访问点内联比较一次形状”是同样多的比较，JIT 也是这个价。能超过 JIT 的只有“根本不用查”的情形。按这个标准分四个机制，按收益/代价排序：

**4a. 库的高阶函数按调用点特化（不用查）。** 热点里的典型：`results.sort(byScore)` 的 `a.score`、`items.some(x => isNode(x))`、`arr.map/filter/forEach/reduce/find`、`Map.forEach`。今天这些回调经 lib 的同一份实现被通用调用，回调逃逸、参数全 Top；而数组的元素事实求解器本来有（按分配点）。做法：lib 的小型高阶函数在每个（热的）调用点克隆一份，回调成为已知目标、可内联，元素事实直接流进回调参数。现有 inline_spec.rs 已有回调集克隆（每函数 4 份、全程序 64 份的上限），把上限换成按体积预算和静态热度（循环可达）决定。这是纯求解器 + 内联的事，没有运行时检查，JIT 靠内联 builtin 做同样的事但要守卫。
**4b. 已知形状的拷贝和构造（不是读取，是 1059 ms 的拷键）。** `Object.assign(lit, x)`、展开 `{...a, k: v}`、解构：源和目标形状已知（或入口查到）时直接按槽拷贝、目标一次分配到最终隐藏类；形状未知时按隐藏类缓存“拷贝计划”（源 hc → 目标 hc + 槽映射），不逐键查。归 v2rt（已在 A 段清单里）。
**4c. 接口当作布局族（查一次，查的方式和类一样）。** 槽位顺序和键的插入顺序是两回事（键顺序在隐藏类的 keys 里，槽位可以另排）。所以：对象字面量在创建点有上下文类型 `I`（接口或对象类型别名）时，按 `I` 的成员表的规范顺序分配槽（`extends` 的基接口在前，形成和类一样的布局链），不管字面量里键写的顺序；`Object.keys` 顺序不变。于是“接收者静态类型是 `I`”的访问和类一样：入口或调用点做一次布局族检查（一次取数一次比较），函数体常量槽直取，可以经 `t_` 入口传给同样期待 `I` 的被调者而不再查。区别于类：不在族里的对象是合法的（`JSON.parse` 的结果、没有上下文类型的字面量、同时满足两个无关接口的对象），所以检查失败**不能报错，要落到通用函数体**——有契约的函数出两份函数体，只对热函数做（体积），冷函数只出通用体。
  - 多态的“方法键”（valibot 的 `schema['~run'](…)`，上百种字面量形状）：同一接口的所有字面量把这个键放在同一个槽，调用点变成“布局族检查 + 定槽取函数 + 间接调用”，不需要多态内联缓存。这是 JIT 做不到的（它面对上百个形状只能走慢路径）。
  - 一个字面量的上下文类型有多个候选（联合、泛型）时不入族，照旧。
**4d. 其余（any、字典式对象 `{[k: string]: number}`、JSON 数据）**：只做 A 段的内联缓存。字典式对象（fuse.js 的 `patternAlphabet[c]`）另算：声明为索引签名且键是单字符/小整数时用专门的表，放在 3b（按声明类型选容器实现）里。

**先量后做。** 4c 的收益取决于“静态类型为接口的访问里，接收者实际来自带同一上下文类型的字面量”的比例。先做普查（计数构建，默认关）：对未命中特化的每个热访问点，记录接收者对象的创建点种类（带上下文接口类型的字面量 / 无上下文类型的字面量 / 类实例 / JSON.parse / Object.assign 与展开的结果 / 其他）和每点的形状种数，按毫秒加权。同一次普查给出 4a 的覆盖（接收者是高阶函数回调的参数、元素来自单一分配点的数组）。普查结果决定 4a/4c 的先后和是否值得两份函数体的体积。

**普查结果与修订（2026-12-09；十个代表库未特化访问共 3325 ms）：**

| 去向 | 占比 | 处理 |
|---|---|---|
| 对象拷键（几乎全是 minisearch 一处 `Object.assign`，源和目标运行时各只有一个隐藏类） | 31% | 4b：按隐藏类缓存拷贝计划（v2rt，A 段） |
| 内建对象接收者（数组、字符串、Map 的结果等，经参数/字段到达） | 20% | 第 3 步（内建种类契约）+ A 段的元素/length 内联 |
| 类接收者但不是经 `this`（参数、字段），另有 127 ms 是内联后的 `this` | 11% | 第 1 步的扩展：参数契约 `p: C`、1b |
| 接口的联合/交叉/泛型（valibot、yaml、p-queue） | 11% | 只做内联缓存 |
| 4a 高阶函数回调（几乎全是 minisearch 的 `byScore`） | 6% | 低优先级；随 inline_spec 的预算调整顺带做 |
| 4c 接口布局族（按上面的定义） | 4% | **不做**。valibot 的字面量上下文类型是对类型参数的交叉、yaml 经联合读取，“创建点的上下文类型”都接不住；多态方法键（>4 形状）在实测里是 0 |
| 字典 3%、any/JSON 5%、其余 | 14% | 内联缓存；字典归 3b |

按毫秒加权，这些访问点运行时见到的隐藏类：1 个的占 61%，2–4 个 22%，多于 4 个 17%。所以**接口/字面量这一半的答案就是 A 段：单态内联缓存的命中路径内联进生成的代码**（61% 一次比较命中），再加拷贝计划缓存；不需要新的布局机制。4c 和全局键着色都不再考虑，除非以后的程序（pi）给出不同的数据——pi 这次没量（v2-gap 没有 pi 负载），补上之前这个结论只对库表成立。

## 12. 不进堆：逃逸分析与栈上分配（2026-12-09）

### 12.0 为什么
- 分配 + 回收占早期库表差距的 36%（分配 2368 对 154 ms，回收 3697 对 1730 ms；两者做到 Node 的水平几何平均 1.50 → 1.388）。
- 今天唯一的“不分配”是标量替换（predict.rs:3521 起）：只对键数 1–32、形状已知的对象字面量，且所有使用都是对自己键的读写。类实例、闭包环境、数组、迭代器结果、剩余参数、传给任何函数的对象，一律进堆。
- Go 的做法：全程序逃逸分析，不活过创建它的函数的值放在栈上——包括传给“不保存它”的被调函数的值。这比标量替换宽得多：对象可以整个存在、可以被取地址、可以传给别人，只是不能活得比栈帧久。
- 我们的回收器保守扫描 C 栈（§8）：栈上对象里的指针天然被当作根，不需要栈图、不需要登记。这是这套设计的现成优势。

### 12.1 分析
- 每个函数对每个参数（含 `this`、闭包环境）给一个摘要：`不逃逸` / `只经返回值逃逸` / `逃逸`。自底向上沿调用图（强连通分量内迭代到不动点）计算；调用目标未知 = 逃逸。契约（§11）让 `this.m()` 的目标已知，所以两者相乘：类的方法大多拿得到摘要。
- 值逃逸的途径：存进堆对象或全局、被逃逸的闭包捕获、作为返回值/抛出值/yield 值/await 的操作数、传给摘要为“逃逸”的参数、取了会外传的派生指针（`arr.slice` 这类返回新对象的不算）。
- lib 是 TS，同样算摘要（`Array.prototype.forEach` 的回调参数“不逃逸”，`push` 的实参“逃逸”）；C 写的原生函数手工标注，未标注 = 逃逸。
- 分配点可放栈上的条件：值不逃逸出本函数；大小静态已知且不超过上限（先定 256 字节，数组看字面量长度）；不在循环里，或在循环里但不活过本次迭代（没有跨迭代的使用）——后一种用固定的帧槽位每次迭代复用，绝不在循环里增长栈。
- async 函数和生成器的帧在堆上，第一步不做（以后可把这些对象嵌进帧对象）。

### 12.2 表示与运行时
- 栈上对象和堆对象同一布局（`hc` + 槽），就是 C 函数里的一个局部结构体；指向它的 `TsnV` 编码不变。读写它的代码不需要知道它在哪。
- 写屏障：往栈上对象写不需要屏障——分配点已知时静态省掉；经指针写时屏障按地址范围判断（栈地址不在堆的范围里，本来就要过滤）。
- 标记：保守栈扫描把栈上对象的槽当根。标记阶段遇到指向栈的指针直接忽略（不在堆范围内）。堆里不可能有指向栈对象的指针（这正是“不逃逸”）。
- 会增长的数组：头在栈上，元素块超过内联容量时改到堆上（头不动，所以指向它的指针不变）。
- 闭包：不逃逸的闭包（传给 `forEach/map/sort` 的箭头函数，在 4a 特化或内联之后尤其多）环境和函数对象都在栈上。

### 12.3 安全
- 分析错了就是悬空指针，这是这项工作唯一的风险，必须有运行时网：`TSN2_VERIFY`（语料的第二模式已经在跑）下，(a) 每个把值写进堆/全局/返回的点检查该值不是当前栈范围内的地址；(b) 函数返回前把栈上对象的 `hc` 写成毒值。任何一个触发都是编译器 bug，响亮报错。合入门槛：语料和 tests/v2 在该模式下全过。
- 开关 `TSN_V2_OPT=stack` / `-stack`，默认关到门槛过。

### 12.4 次序与判定
1. **先量上限（计数构建，默认关）**：每个分配记录分配点和创建它的帧；在写进堆/全局、被返回、被逃逸闭包捕获时标记“已逃逸”；对象死亡或程序结束时统计——按分配点给出“从未逃出创建帧”的次数和字节。库表全表 + pi 一轮。同时报：其中多少已经被标量替换拿走，多少卡在“传给了未知/未摘要的函数”。
2. 摘要 + 对象字面量和类实例（配合 §11 第 2 步的构造内联）。
3. 闭包环境与函数对象、数组字面量、迭代器结果、剩余参数。
4. 循环内的帧槽位复用。
- 采用条件：库表的分配 + 回收毫秒（tools/v2-gap.sh）下降 ≥ 30%，或几何平均 ≥ 5%；VERIFY 模式零触发；pi .text 不增（栈上分配的代码比调分配器短，预期略减）。

## 13. 训练运行与 AGO（2026-12-09）

- **问题**：JIT 唯一比我们多知道的是运行时的实际分布（每个访问点的形状、每个调用点的目标、哪些代码热）。我们用静态估计代替（循环可达 = 热），它不准，于是反复出现同一个矛盾：pi 要小、库要快（§11.8 的内联预算、emit_c_cold 的外联策略都卡在这里）。
- **方案**：`tsn build --profile-gen` 出一个带计数的可执行文件（每个函数入口计数、每个属性访问点的隐藏类直方图前 4 名、每个间接调用点的目标前 4 名、分支方向）；用户跑一遍测试或典型输入，得到一个 profile 文件；`tsn build --profile-use=<文件>` 读它来决定：内联预算按实测热度分配、访问点按实测形状特化（入口守卫 + 通用回退，即 §11.5 的推测契约有了依据）、函数冷热分区（冷代码外联并按体积优化）、并把同一份数据传给 gcc 的 `-fprofile-use`。没有 profile 时行为和今天完全一样。
- **它不是什么**：不是解释器、不是字节码、不是运行时分层；运行时没有任何新机制，产物仍是一个静态可执行文件。它是编译期输入多了一个文件（Go、Rust、C/C++、.NET Native AOT 都有同样的选项）。
- **代价**：构建两遍；用户要有一次有代表性的运行；profile 过期（代码改了）时要能按函数名 + 源位置模糊匹配并退化。
- **先看 gcc 自带的那一层值多少**（`-fprofile-generate/-fprofile-use` 直接加在我们生成的 C 上，不改编译器）。如果它就有 ≥10%，说明信息的价值是实的，再做我们自己的。
- **结论**：默认构建不要求用户做训练运行；运行时自身发布预训练 profile（`rt/prof/`），用户程序可由代理提供静态 AGO 提示（[docs/ago-v2.md](ago-v2.md)）。

## 14. 两份静态代码与单向出口评估（2026-12-09）

**状态（12-09 13:20Z）：出口机制（14.1、14.3、14.4）经上限实验否决，不做；结论与由此得到的做法见 14.7。14.0 的观察仍然成立，但它值的量比预想小。**

### 14.0 洞见：JIT 快在“出口不汇合”，不在“会猜”
- 优化型 JIT 的一个检查失败时，不是走旁边的慢分支再汇合，而是离开优化代码、把状态交给基线代码从同一位置继续（OSR exit）。因为没有汇合，检查之后的事实对其后全部代码成立：可以连续内联、消对象、把数留在寄存器、把检查提出循环。
- v2 今天的每个守卫都是“失败 → 同函数里的通用路径 → 汇合”（§4：“每条展开都保留通用路径，守卫失败就跳到同函数里的通用路径”；生成的 C 是 `hc == H ? o->s[i] : tsn2_get(o, k, &ic)`）。汇合点上值又变回“也许是通用路径的结果”，下一步操作必须重查。所以我们每步都查，JIT 查一次。早期剖析中“出线运行时 29.5 s 对 16.7 s”和“数字/类型检查开销”正是这件事的两个侧面。
- §11 的入口契约是它的特例：只覆盖入口处就能查的值（`this`、参数）。函数中途才出现的值——字段读出的对象、调用的返回值、数组元素、`Map.get` 的结果——还在汇合。接收者普查里未特化访问的大半属于这一类。

### 14.1 结构
- **通用版 G**：每个函数一份，语义完整，就是今天的代码。按体积优化、放冷区、助手尽量出线（子例程串接风格，密度优先）。G 带**恢复点**：除了正常入口，还能从函数中间若干位置接手执行。
- **静态版 S**：只给热区域（函数、循环体，或沿热路径的一条线）。S 里的每个假设是一个**出口**：不成立就在该处把当前状态交给 G 的对应恢复点，由 G 跑完剩余部分并返回；不回到 S。出口之间是无汇合的静态代码，§11 的常量槽/直接调用、内联、标量替换、§12 的栈上分配、f64/i32 表示、检查上提都在这里做。
- 两份都是提前编译的机器码。没有解释器、没有字节码、没有运行时编译、没有计数器触发的层间切换；哪些区域有 S、S 假设什么，在编译期定。
- 调用：调用者调被调函数的 S 入口（若有），S 的入口假设（=§11 的契约检查）不成立就整体转 G 入口。循环：S 版循环在前置块查循环不变的假设；循环体内的出口只放弃当前这次调用的剩余部分（第一版），“只放弃本次迭代”（循环由共同的驱动、每次迭代重新进 S）在数据显示出口风暴时再做。

### 14.2 假设从哪来（可靠程度递减；前面的能定就不用后面的）
1. 声明（§11：类、基本类型、内建种类）。
2. 求解器证明（无需检查，无出口）。
3. **键集合反推形状**（封闭世界独有，不需要运行时观察也不需要 agent）：一个值在区域内被访问的键的集合，与全程序所有对象形状（类、带形状的字面量创建点）求交；候选唯一 → 假设它；候选 2–4 个 → 按候选分支（每支内无汇合）或取静态估计最可能的一个。普查显示这些访问点按毫秒 61% 运行时只有一个隐藏类。
4. **AGO 提示**（§13，v2ago 车道）：以上定不下来的点由 agent 填“通常是什么”；agent 还负责标出哪些区域热（值得有 S）、分支的常见方向（决定热路径怎么走）。提示错只会多走出口，不会算错。
- 通用经验假设（解释器实现者的常识，作为没有任何信息时的默认）：对象建成后形状不变；访问点单态；小整数不溢出；数组无空洞、不越界读；内建原型未被改动（已有 closed 模式的把关）；函数按声明的参数个数调用。

### 14.3 热路径而不是热函数（tracing 的做法，控制代码量）
- S 不复制整个函数：沿热路径（分支方向来自静态估计/AGO）取基本块，冷分支不进 S，直接变成出口。跨调用时做**部分内联**：只把被调函数的热路径并进来，其余留在它自己的 G 里（出口到“调用者 G 在该调用点的恢复点”即可，由 G 正常调用被调函数）。
- 代码量规则：(1) 只有热区域有 S；(2) 有 S 的函数，其 G 标冷、按体积编译；(3) 无 S 的函数只出 G、少内联；(4) 全程序 S 的总量设预算（先定：不超过 G 总量的 15%；pi 的 .text 不增）。每次交付报 S/G 各自的字节数。

### 14.4 出口的机制
- G 的恢复点：G 函数多一个入口 `g_f_resume(point, 状态…)`，体内 `switch(point)` 跳到对应位置——就是 async/生成器已有的“可从中间恢复的状态机”发射方式（LIR 的帧操作），不带堆帧：状态经参数/一个栈上的结构传入。恢复点只设在 S 实际有出口的位置。
- 状态物化（出口处，冷代码）：S 里以 f64/i32 存在的值装箱；被标量替换或放在栈上的对象在出口处建成堆对象（字段取当前值）；S 里已经完成的副作用不重做——所以出口只能设在 MIR 指令边界、且该指令尚未产生副作用之处（检查先于副作用，这是 MIR 展开时的不变式）。
- 每个出口带一个计数器位置（仅计数构建）：出口被走的次数是 AGO 修订提示的依据（“这个假设常常不成立”），也是我们发现“出口风暴”的手段。
- 正确性网（先于任何默认开启）：`TSN_V2_OPT=exitstress`——强制每个出口按（可配置的）频率失败，程序输出必须与只用 G 的构建逐字节相同；语料和 tests/v2 全过才算数。这是 JIT 里最容易出错的部分，测试强度按它来定。

### 14.5 与现有各节的关系
- §11 入口契约 = S 的入口出口；`t_` 入口 = “已在 S 里、假设已成立”的调用。实现上 predict_contract / ContractChk 推广为“假设 + 出口”。
- §3.5 的证明、§12 的栈上分配、4a（库高阶函数按调用点特化）都在 S 里生效范围更大，因为调用目标和形状在出口之后是事实。
- emit_c_cold 的外联策略变成“G 的发射方式”；predict_hot 的静态热度变成“哪些区域有 S”的默认来源，AGO 覆盖它。
- A 段（快路径内联）仍然要做：G 里的单态缓存命中路径、S 里不可消除的检查，都要是内联的。

### 14.6 次序与判定
0. **上限实验（先做，不让其他车道转向）**：`assume` 模式——假设来自一次计数运行（每点的实际形状/类型/目标，等同完美提示），S 覆盖所有热函数，出口实现为“报错终止”（不需要恢复点和物化）。量库表全表：时间（对 master、对 Node、对 Bun）、S 的代码量。这给出本节的收益上限，也给出“出口有多少个、分布在哪”。
1. 出口机制（恢复点 + 物化 + exitstress），函数级 S，假设来源 = 声明 + 求解器 + 键集合反推。
2. 热路径（冷分支出口、部分内联）。
3. AGO 提示接入（v2ago 的清单与格式）。
4. 循环不变假设上提、迭代级重入。
- 采用条件：上限实验显示库表几何平均 ≥ 15% 才做第 1 步；第 1 步合入条件：exitstress 全过、pi .text 不增、库表几何平均 ≥ 8%。

### 14.7 上限实验的结果与结论（2026-12-09）
- 做法：`TSN_V2_OPT=assume`，事实来自一次计数运行（同负载，等同完美提示）。A = 每个值点查一次；T = trust，事实全部保留、零检查（任何检查摆放方式的上限）；TD = 只信 TS 声明给出的原语类型（`TSN_V2_TYPES=trust`）。
- 数（对当时的 master，几何平均）：A 1.02（检查总次数是 master 守卫的 0.95–2.1 倍——在值点加检查得不偿失）；**T 12 库 0.865 → 合入契约/槽种类后的 master 上 0.894，全表 28 库 0.938**；TD 12 库 0.945–0.965，全表 0.999；按事实类别单开：原语+int 0.899、隐藏类 0.941–0.952（this 0.971、参数 0.980）、调用目标 0.981；放宽内联（INLX=2/4）无增益。.text 小 3–11%。
- 判定：低于 14.6 的 15% 线，且是上限 → **不做恢复点/物化/出口**。G/S 两份代码的结构也不做。
- T 不是真上限的原因（残余守卫普查）：除真多态（valibot 57%、yaml 47%）外，大量残余是**封闭世界里静态可定而编译器没消费**的点——原语接收者上的内建方法（smol-toml 56%、htmlparser2 40%）、原型上的方法加载（marked 45%）、全局内建读（colord 32%）、私有字段（minimatch 46%）、读不存在的键（lru-cache 48%）；另有类型化数组的边界检查（固有）。这些不需要任何推测。
- T 之后分配+GC 时间不变，占剩余差距的 51%（6 库）。
- 由此定下的做法（全部不需要出口）：
  1. **声明事实 = 边界检查 + 读处零检查**，不走未定义行为（实测 9099 个执行到的点里 11 个与声明不符，如声明 string 实传 undefined）：参数在入口查、不符落通用体；字段在写处查（`tsn2_hc_kind` 槽种类表；通用路径的违规写把对象迁到无种类的孪生隐藏类，编译过的静态类型写违规则响亮报错）；返回值在 return 查。
  2. **契约放宽**：布局从 init 前缀放宽到全部已声明字段；方法被当作值读取后仍可用契约；对象字面量方法与接口/字面量类型参数的契约（§11 的 1b）。
  3. **静态 int32 推断**：全部写入点/入边都是 int 来源的字段、参数、phi 用 int32 表示，溢出检测转 f64。
  4. **静态消除**：原语接收者的内建方法直接调用；按名字的全程序类层次分析（目标唯一且可证明时出无守卫的 Direct——逃逸分析只能消费这种——否则身份守卫）；全局内建绑定常量化；私有字段固定槽。
- 同日的其他上限结论：拷贝式新生代 0–3%，不做（地址哈希等硬约束）；调用者侧静态栈上分配实际只能挪走 1.2% 的分配，不做；零成本异常 ≤2%，不做；模块初始化快照：热访问接收者属于 init 期对象的中位数 12%，暂不排；gcc 训练优化 0.821 中约 80% 来自运行时部分 → 预训练好的运行时 profile 随编译器发布（`rt/prof/`）；换 clang/LTO/指令集/对齐/大页均无额外收益。
- 剩余缺口的方法：横向各项按已量上限相乘约 0.78（对 Bun ≈1.24），不足的部分改为纵向——逐库看对 Bun 最差的库慢在哪个内建/哪段运行时。

## 15. 内存模型的优势：在 V8 做不到的地方赢（2026-12-10）

### 15.0 为什么（事实）
- 生产环境 Node.js 守护进程会话流负载（空闲机、加锁、同工作量）：tsn 40.83 s 对 Node 33.79 s，多 21%。多出来的全在运行时：UTF-8 解码 +0.47 s/120 s、切行与查找 +0.45、GC 与分配 +0.8、属性袋读写约 2.5 s（剖析占比，perf 少计约 23%）。tsn 在系统调用上反而省 1.45 s。
- 至今的性能工作主要是“和 V8 做同一件事、做得更快”（契约、站点缓存、内联、正则）。那条路的上限是追平；在“对象怎么放、什么时候死、字节怎么表示”上，我们有 V8 没有的东西：封闭世界、声明类型、编译期逃逸信息、事件循环归我们管。本节只收这类项目。
- §12（按栈帧的逃逸分析 + 栈上分配）已经试过并关闭：静态证明只拿到普查上限的约 3%，主因是值经返回值逃逸（类实例 82%）和传给未知调用。**本节的项目都不依赖“活不过栈帧”的证明**。

### 15.1 回合边界的年轻代回收（运行时，小）
- 事实：一次事件回调（宏任务）结束、回到事件循环时，C 栈几乎是空的；这一回合产生的临时对象（每行的串、split 数组、解析出的事件、清洗属性时复制的字典）此刻大多已死。
- 做法：年轻代回收（§8 的 sticky mark bits 次要回收）优先在回合边界触发：分配阈值到了先记账、不立刻收（硬上限 = 阈值的 2 倍时照常立即收，内存上界不变）；回到事件循环、处理下一个宏任务之前收。此时保守栈扫描几乎无根、不产生误钉，存活的只有真正被留下的对象。
- 判定：会话流负载的 GC 毫秒与晋升字节；库表全表不变差（库是同步基准，回合边界少，按硬上限退化为现状）。

### 15.2 按声明类型直接解析 JSON（编译器 + 运行时，中）
- 事实：`const e = JSON.parse(line) as ClaudeEvent`、`JSON.parse(s) as T`、经 zod 等校验后当 `T` 用——解析结果被当作哪个类型，编译期大多知道。现在先建通用字典（每个键一次 intern + 字典插入），之后每次读又走通用路径（站点清单 (b) 类）。
- 做法：在“解析结果流向的类型已知”的调用点，生成按该类型的**解析计划**：期望的键序、每个键的槽位、值的种类（数、串、布尔、嵌套计划、数组）。运行时解析器按计划走：键与期望一致就直接写槽（建出来的对象就是该类型的隐藏类，后续读是定槽读）；任何不一致（多键、缺键、键序不同、值种类不符）**就地转为通用解析**，结果与 `JSON.parse` 完全相同。不是信任类型：类型只决定猜什么，猜错只是慢路径。
- 语义：键序决定隐藏类（`Object.keys`、`JSON.stringify` 的顺序必须与 Node 一致），所以计划按“最常见的键序”，键序不同即落通用；`__proto__` 键、reviver、重复键走通用。
- 判定：会话流负载 JSON.parse 与之后的属性读毫秒；新增的计划代码计入 pi .text 预算（计划是数据表，不是代码）。

### 15.3 字节进、字节出：单字节串与 Buffer 少转码（运行时，中）
- 事实：长运行 Node.js 守护进程读子进程输出（字节）→ 解码成串 → 切行 → 解析 → 序列化 → 编码成字节发出。V8 的串是 Latin-1/UTF-16，必须转码；我们的单字节串表示可以让纯 ASCII 段的解码/编码退化为 memcpy（甚至长度即字节数）。
- 做法：(1) 解码/编码的 ASCII 快路径；(2) 进一步：Buffer→串时若整段 ASCII，串与 Buffer 共享底层存储（只读视图），Buffer 之后被写时先复制（写时复制标记在 Buffer 头上；只在发生过共享的 Buffer 上检查，typed array 的热写循环不受影响——编译期能证明“共享过的 Buffer 不会再被写”的站点连检查也省）；(3) `JSON.stringify` 结果直接写进发送缓冲（串只在被留下时才物化）。
- 判定：先由分配寿命普查给上限（Buffer→串→Buffer 往返字节、其中只读与纯 ASCII 的比例）；(2)(3) 只有上限 ≥ 会话流 CPU 的 5% 才做。

### 15.4 回合区域（以后，视 15.1 的数据）
- 若 15.1 后 GC 仍是大头：本回合分配进单独的区域，回合结束时只从记忆集（老对象→区域的写屏障记录）和全局出发标记区域，存活者原地转老（不移动），其余整块归还。这是“按事件循环的分代”，比按分配量触发的次要回收少扫栈、少误钉。先不做，等数据。

### 15.5 次序
1. 会话流的分配寿命普查——决定 15.1/15.3/15.4 的收益上限。
2. 15.1（事件循环轮次边界 minor GC）与 15.3(1)（ASCII 编解码快路径）并行推进。
3. 15.2 设计细化后开车道（接口：解析计划的表示放 rt，计划生成放 src 独立文件，只在 JSON.parse 的降低处加一行分派）。
4. 每项交付都报：会话流 CPU（/proc 计，锁机）、库表全表（严格口径）、pi .text。
