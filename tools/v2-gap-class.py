#!/usr/bin/env python3
"""v2-gap-class.py — the cost categories of tools/v2-gap.sh's stacks, v2 and Node with the same categories (docs/REPORT-v2gap.md).
  v2-gap-class.py <dir> [<dir> ...]           table 1 (ms per category, v2 | Node, per library) and table 2 (what each category costs
                                                the geometric mean), from every <dir>/<lib>/ that tools/v2-gap.sh wrote
  --lib <name> --cat <k> [--side v2|node]       the frames that make up one cell (where a number comes from), TOP=40 rows
  --unknown                                     frames that fell to "other" by default (rules to write), both sides
  --top <name> [--side v2|node]                 the hottest user functions (category 9) of one library: self ms, JS name
  --fn <name>                                   per JS function: v2's code in it | out-of-line runtime it calls; Node JIT self | builtins
  --inl                                         v2's categories split: code inlined into the program's functions + out-of-line runtime
  --md                                          tables as Markdown

How a sample is classified (both sides): its stack is walked from the leaf towards main. Each frame gets a rule: (category,
mode) or no rule (a user function or an unknown frame). mode "T" (transparent: libc, kernel, type tests, boxing, string hashing,
V8's C++ helpers): the frame takes the category of the first categorized frame above it *before the walk reaches user code*, its
own when there is none. The first non-transparent categorized frame decides, except that an allocation / GC frame anywhere
between the leaf and the first user frame wins (so allocation inside a string builtin counts as allocation). A sample whose
first decisive frame is user code is category 9 (pure user code); one with no decisive frame at all is 10.
Milliseconds: the category's share of the main thread's samples times the program's best wall-clock time (the `times` file).
"""
import collections, glob, gzip, math, os, re, sys

CATS = ["prop", "call", "alloc", "gc", "str", "regex", "coll", "num", "exc", "user", "other"]
TITLE = {"prop": "1 property", "call": "2 calls", "alloc": "3a alloc", "gc": "3b GC", "str": "4 strings", "regex": "5 RegExp",
         "coll": "6 Map/Set/Array", "num": "7 numbers/types", "exc": "8 exc/gen/async", "user": "9 user code", "other": "10 other"}
GCSET = ("alloc", "gc")

# ---------------------------------------------------------------- v2: runtime functions (rt), by name first, then by file
V2_NAME = [  # (regex on the function name, category, mode)   mode T = transparent (takes a categorized caller's category); first match
    (r"^tsn2p?_(stricteq|strict_eq[a-z_]*|floor|ceil|round|trunc|minmax|min|max|abs|sqrt|number_[a-z_]*|el)$", "num", ""),
    (r"^__tsn2_js_[a-z_0-9]*$", "coll", ""),                   # natives of lib/js (the built-ins written in TS)
    (r"^tsn2p?_(set_has|setp_[a-z_]*|set_add|set_delete)$", "coll", ""),
    # type tests, boxing, unboxing: their own category only when user code calls them directly
    (r"^tsn2p_isfnc$", "call", ""),
    (r"^tsn2p_ty[a-z]+$", "num", ""),                          # typeof tests of a predicted kind (typeof x === "object")
    (r"^tsn2p_index_of$", "coll", ""),
    (r"^tsn2p_charcode_rope$", "str", ""),
    (r"^tsn2_(global_parseint|global_parsefloat|number_parse[a-z_]*|parse_num[a-z_]*)$", "str", ""),
    (r"^tsn2p_callm?f?_cca$", "str", ""),                  # charCodeAt through the method's cache
    (r"^tsn2p_callm_(floor|ceil|round|abs|max|min)$", "num", ""),                       # the guard of a direct call (is the callee the predicted function)
    (r"^tsn2p?_(is[a-z0-9_]*|num|numr|o|s|sv|bool|nullish|truthy|truthy_[a-z]+|tag|kind|undef|isundef)$", "num", "T"),
    (r"^tsn2_(str_hash|stab_find|intern_str|cu|flat|str_unit|key)$", "str", "T"),
    (r"^tsn2_(wb|set_wb|set_elem_wb|card[a-z_]*|wb_[a-z_]*)$", "gc", ""),
    (r"^tsn2_(alloc|alloc_noinit|alloc_[a-z_]*|salloc[a-z0-9_]*|obj_alloc|new_obj|new_arr|arr_alloc|bin_[a-z_]*|free_put|gc_slow|surv_push|hole_retire)$", "alloc", ""),
    (r"^tsn2_(major|minor|gc_[a-z_]*|visit[a-z_]*|mark[a-z_]*|sweep[a-z_]*|scan_[a-z_]*|run_sort|run_end|starts_clear|gi|intern_sweep|weak_[a-z_]*)$", "gc", ""),
    (r"^tsn2p?_(closure[a-z_]*|call[a-z0-9_]*|apply[a-z_]*|bind[a-z_]*|construct[a-z_]*|new_call|invoke[a-z_]*|args_[a-z_]*|arguments[a-z_]*|fn_[a-z_]*|this_[a-z]*fn)$", "call", ""),
    (r"^tsn2p?_(getm[a-z0-9_]*|setm[a-z0-9_]*|loadm[a-z_]*|storem[a-z_]*|pic_[a-z_]*|ic_[a-z_]*|hc_[a-z_]*|priv_[a-z_]*|get|set|get_[a-z_]*|set_[a-z_]*|getc_[a-z_]*|setc_[a-z_]*|slot[a-z_]*|global_get|global_set|has[a-z_]*|in_op|delete[a-z_]*|define[a-z_]*|get_proto|get_super|ov|object_[a-z_]*|own[a-z_]*|keys[a-z_]*|copy[a-z_]*|getlen|get_elemn|tald|ta_get|ta_getn|ek_load|ek_store|bytes_elem_set|ta_elem|ta_set[a-z_]*)$", "prop", ""),
    (r"^tsn2p?_(charcode|str[a-z0-9_]*|case|sb_[a-z_]*|numfmt|tostr|tostring|dtoa[a-z_]*|fromcharcode[a-z_]*|tonum_str|parse_(int|float)[a-z_]*|concat[a-z_]*|cat[a-z_]*)$", "str", ""),
    (r"^tsn2p?_(re|regex|rx)[a-z0-9_]*$", "regex", ""),
    (r"^tsn2p?_(coll[a-z_]*|mapp_[a-z_]*|setp_[a-z_]*|map_[a-z_]*|set_has|svz_hash|arr_[a-z_]*|array_[a-z_]*|iter[a-z_]*|spread[a-z_]*|destr[a-z_]*|sort[a-z_]*|relidx|forin[a-z_]*|for_in[a-z_]*|this_coll)$", "coll", ""),
    (r"^tsn2p?_(lt|le|gt|ge|eq[a-z_]*|lt_[a-z]+|le_[a-z]+|gt_[a-z]+|ge_[a-z]+|add|add_[a-z]+|sub[a-z_]*|mul[a-z_]*|div[a-z_]*|mod[a-z_]*|neg[a-z_]*|inc[a-z_]*|dec[a-z_]*|b(and|or|xor|not)[a-z_]*|shl[a-z_]*|shr[a-z_]*|ushr[a-z_]*|stricteq|looseeq[a-z_]*|samevalue[a-z_]*|toi32|touint32|toint[a-z_]*|tonum[a-z_]*|tonumeric|fmod|eqnum|typeof[a-z_]*|instanceof[a-z_]*|math_[a-z0-9_]*|big[a-z_]*|exp[a-z_]*|pow[a-z_]*)$", "num", ""),
    (r"^tsn2p?_(throw[a-z_]*|exc[a-z_]*|try[a-z_]*|catch[a-z_]*|err[a-z_]*|unwind[a-z_]*|gen[a-z_]*|async[a-z_]*|await[a-z_]*|promise[a-z_]*|prom[a-z_]*|resume[a-z_]*|micro[a-z_]*|loop[a-z_]*|job[a-z_]*|require_obj_coercible|stack[a-z_]*|site[a-z_]*)$", "exc", ""),
]
V2_FILE = {  # file -> category (functions no name rule matched)
    "tsn2_gc.h": "alloc", "tsn2_gc_impl.h": "gc", "tsn2_gc_idle.h": "gc", "tsn2_gchist.h": "gc", "tsn2_weak.h": "gc",
    "tsn2_hcfind.h": "prop", "tsn2_hckeys.h": "prop", "tsn2_hctree.h": "prop", "tsn2_getcache.h": "prop", "tsn2_setcache.h": "prop",
    "tsn2_pic.h": "prop", "tsn2_priv.h": "prop", "tsn2_copyprops.h": "prop", "tsn2_ownkeys.h": "prop", "tsn2_proxy.h": "prop",
    "tsn2_modns.h": "prop", "tsn2_integ.h": "prop", "tsn2_integ_lib.h": "prop", "tsn2_class.h": "prop", "tsn2_primw.h": "prop",
    "tsn2_littree.h": "alloc", "tsn2_obj.h": "prop", "tsn2_opt.h": "prop",
    "tsn2_str.h": "str", "tsn2_strfn.h": "str", "tsn2_lib_str.h": "str", "tsn2_width.h": "str", "tsn2_icu.h": "str", "tsn2_icuseg.h": "str",
    "tsn2_regex.h": "regex",
    "tsn2_coll.h": "coll", "tsn2_arr.h": "coll", "tsn2_arrsub.h": "coll", "tsn2_iter.h": "coll", "tsn2_iter_lib.h": "coll", "tsn2_sort.h": "coll",
    "tsn2_syn.h": "coll", "tsn2_bytes.h": "coll",
    "tsn2.h": "num", "tsn2_cold.h": "num", "tsn2_big.h": "num",
    "tsn2_exc.h": "exc", "tsn2_async.h": "exc", "tsn2_loop.h": "exc", "tsn2_err.h": "exc", "tsn2_stack.h": "exc", "tsn2_unwind.c": "exc",
    "tsn2_srcpos.h": "exc", "tsn2_site.h": "exc",
    "tsn2_args.h": "call", "tsn2_fncnt.h": "call", "tsn2_fnlen.h": "call", "tsn2_fnsrc.h": "call",
}
V2_LIBC = [  # shared objects
    (r"^(malloc|calloc|realloc|cfree|free|_int_malloc|_int_free|__madvise|__mmap|munmap|mmap.*|brk|sbrk)@", "alloc", ""),
    (r"^(fmod|floor|ceil|pow|exp|log|round|trunc|__fmod|__ieee754.*|strtod|__strtod.*)@", "num", ""),
    (r"^(qsort|msort.*)@", "coll", ""),
    (r"^lre_[a-z_0-9]*@|^[a-z_0-9]*@libregexp|@libregexp", "regex", ""),
    (r"^[^@]*@libm\.so", "num", ""),
]

# ---------------------------------------------------------------- Node: builtins (Builtins_*), runtime functions, C++, JIT code
N_RULES = [  # regex on the frame (symbol@dso), category, mode
    (r"^JS:[*+^~]", "user", ""),
    (r"^RegExp[:.]", "regex", ""),
    (r"^Builtins_(RecordWrite|EphemeronKeyBarrier|IndirectPointerBarrier|WriteBarrier)", "gc", ""),
    (r"^Builtins_(Allocate|FastNewObject|FastNewFunctionContext|CreateShallow|CreateEmpty|NewArgumentsElements|FastNewClosure|CreateObjectLiteral|CreateArrayLiteral|ArrayConstructor|ArrayNoArgumentConstructor|ArraySingleArgumentConstructor|ArrayNArgumentsConstructor|CloneFastJSArray|CloneObjectIC)", "alloc", ""),
    (r"^Builtins_(Load(Global)?IC|KeyedLoadIC|StoreIC|StoreGlobalIC|KeyedStoreIC|DefineNamedOwnIC|DefineKeyedOwnIC|KeyedHasIC|LoadSuperIC|StoreInArrayLiteralIC|LoadIC|GetProperty|SetProperty|HasProperty|GetPropertyWithReceiver|DeleteProperty|SetKeyedProperty|ObjectPrototypeHasOwnProperty|ObjectHasOwn|LoadField|LoadICTrampoline|KeyedLoadICTrampoline|ForInPrepare|ForInNext|ForInEnumerate|ForInFilter|ObjectKeys|ObjectAssign|ObjectEntries|ObjectValues|ObjectGetOwnPropertyNames|ObjectCreate|ObjectDefineProperty|ObjectFreeze|ObjectGetPrototypeOf|ObjectSetPrototypeOf|ReflectGet|ReflectHas|ReflectOwnKeys|LookupContext|LoadGlobal|StaGlobal|LdaGlobal|LoadFromSuper|CopyDataProperties|SetDataProperties|FindNonDefaultConstructorOrConstruct|LoadNoFeedbackIC|LoadIC_Noninlined|KeyedLoadIC_Megamorphic|LoadIC_Megamorphic|KeyedStoreIC_Megamorphic|StoreIC_Megamorphic|ElementsTransition|GrowFastDoubleElements|GrowFastSmiOrObjectElements|TypedArrayPrototypeLength|TypedArrayPrototypeByteLength)", "prop", ""),
    (r"^Builtins_(Call|Construct|ArgumentsAdaptor|JSEntry|JSConstructEntry|JSRunMicrotasksEntry|InterpreterEntryTrampoline|InterpreterPushArgs|BaselineOutOfLineOSR|BaselineLeave|Compile|InstantiateAsmJs|FunctionPrototype|ReflectApply|ReflectConstruct|FastFunctionPrototypeBind|BoundFunction|CEntry|HandleApiCall|CallApiCallback|CallFunctionTemplate|DeoptimizationEntry|MaglevOnStack|OnStackReplacement|InterpreterOnStackReplacement|ContinueToCode|NotifyDeoptimized|TailCall|StackCheck|ReturnReceiver|JSBuiltinsConstructStub|GenericJSToWasm|CreateClosure|FastNewClosure|NewSloppyArguments|NewStrictArguments|NewRestArguments|FastNewRestArguments|FastNewSloppyArguments|FastNewStrictArguments)", "call", ""),
    (r"^Builtins_(RegExp|StringPrototype(Match|Replace|Search|Split|MatchAll)|RegExpReplace|RegExpExec|RegExpPrototype|RegExpSplit|RegExpMatch|RegExpSearch|RegExpString)", "regex", ""),
    (r"^Builtins_(String|SubString|NumberToString|NumberPrototypeToString|NumberPrototypeToFixed|NumberParseFloat|NumberParseInt|ParseInt|ParseFloat|GlobalParseInt|GlobalParseFloat|StringToNumber|DoubleToI|ToString|NumberToStringSmi|ConvertNumberToString|StringAdd|StringCharAt|StringCodePointAt|StringFromCharCode|StringFromCodePoint|StringIndexOf|StringEqual|StringCompare|StringLessThan|StringGreaterThan|StringRepeat|StringSlice|StringSubstr|StringTrim|StringToLowerCaseIntl|StringToUpperCaseIntl|StringPrototype|StringIterator|StringFastLocaleCompare|StringCharCodeAt|ToLowerCase|ToUpperCase|SymbolPrototypeToString|ArrayPrototypeJoin|ArrayJoin|ArrayPrototypeToString|TypedArrayPrototypeJoin|TemplateLiteral|ToName|NumberToStringHelper|TextDecoder|TextEncoder|StringBuilder)", "str", ""),
    (r"^Builtins_(CreateTypedArray|TypedArrayConstructor|ArrayBufferConstructor)", "coll", ""),
    (r"^Builtins_(Map|Set|WeakMap|WeakSet|FindOrderedHash|OrderedHash|Array|TypedArray|CloneFastJSArray|IterableToList|Iterator|GetIterator|CallIteratorWithFeedback|CreateIterResultObject|ArrayIterator|MapIterator|SetIterator|ArrayFrom|ArrayOf|ArrayIncludes|ArrayIndexOf|ArrayEvery|ArraySome|ArrayFilter|ArrayMap|ArrayReduce|ArrayForEach|ArrayFind|ArraySplice|ArraySlice|ArrayPush|ArrayPop|ArrayShift|ArrayUnshift|ArrayConcat|ArraySort|ArrayTimSort|ArrayPrototype|ExtractFastJSArray|CopyFastSmiOrObjectElements|SpreadIterableToList|IterableToListMayPreserveHoles|IterableToListWithSymbolLookup|DataView|ArrayBuffer|Uint8Array|Int32Array|Float64Array|FlattenIntoArray|ForEach|Includes|IndexOf|LastIndexOf|GroupBy|ObjectGroupBy|MapGroupBy|SortCompare|Merge|Store(Fast|Fixed)Element|LoadJoinElement|ArrayIncludesSmi|ArrayIndexOfSmi|ArrayIncludesSmiOrObject|ArrayIndexOfSmiOrObject|ArrayIncludesPackedDoubles|ArrayIndexOfPackedDoubles|FindOrderedHashMapEntry|FindOrderedHashSetEntry|GrowableFixedArray)", "coll", ""),
    (r"^Builtins_(ToNumber|NonNumberToNumber|ToNumeric|NonNumberToNumeric|ToNumberConvertBigInt|ToInt32|ToUint32|ToIntegerOrInfinity|ToLength|ToBoolean|ToBigInt|Add|Subtract|Multiply|Divide|Modulus|Exponentiate|BitwiseAnd|BitwiseOr|BitwiseXor|BitwiseNot|ShiftLeft|ShiftRight|ShiftRightLogical|Negate|Increment|Decrement|Equal|StrictEqual|LessThan|LessThanOrEqual|GreaterThan|GreaterThanOrEqual|SameValue|Typeof|TypeOf|InstanceOf|OrdinaryHasInstance|OrdinaryInstanceOf|FunctionPrototypeHasInstance|HasInPrototypeChain|Math|Number(IsInteger|IsSafeInteger|IsFinite|IsNaN|Constructor)|GlobalIsNaN|GlobalIsFinite|BigInt|ObjectIs|ToObject|ToPrimitive|NonPrimitiveToPrimitive|OrdinaryToPrimitive|DateNow|DatePrototypeValueOf|BooleanConstructor|Generic(Binary|Unary)|Abs|Ceil|Floor|Round|Trunc|Imul|Clz32|Max|Min|Sqrt|Pow|Log|Exp|Sin|Cos|Atan|Fround|Sign)", "num", ""),
    (r"^Builtins_(Throw|ReThrow|Abort|Async|Await|Promise|PerformPromiseThen|ResolvePromise|RejectPromise|FulfillPromise|NewPromiseCapability|CreatePromise|RunMicrotasks|EnqueueMicrotask|MicrotaskQueue|Generator|ResumeGenerator|SuspendGenerator|CreateGeneratorObject|AsyncFunction|AsyncGenerator|AsyncFromSyncIterator|ErrorConstructor|ErrorCaptureStackTrace|CallSite|StackGuard|SetPendingMessage|GetPendingMessage|IterableToListConvertHoles|AsyncModule|CreateAsyncFromSyncIterator|PromiseResolve|PromiseThen|PromiseConstructor|ReturnGeneratorObject|GeneratorPrototype)", "exc", ""),
    (r"^Builtins_(JsonParse|JsonStringify|JSONParse|JSONStringify|Json|Date)", "other", ""),
    (r"^Builtins_.*Handler(Wide|ExtraWide)?$", "user", ""),         # bytecode handlers: interpreted user code
    (r"^Builtins_(DebugBreak|Lda|Sta|Star|Mov|Jump|Return|Ldar|Test|Inc|Dec)", "user", ""),
    # runtime functions (C++ entered from builtins), by their name
    (r"Runtime_(AllocateIn|NewArray|NewObject|NewClosure|CreateObjectLiteral|CreateArrayLiteral|NewStrictArguments|NewSloppyArguments|NewRestParameter|CreateClosure|NewFunctionContext|PushBlockContext|AllocateByteArray|AllocateSeqString)", "alloc", ""),
    (r"Runtime_(.*IC_Miss|.*IC_Slow|GetProperty|SetKeyedProperty|SetNamedProperty|DefineKeyedOwn|DefineNamedOwn|LoadPropertyWithInterceptor|HasProperty|DeleteProperty|ObjectKeys|ObjectAssign|ObjectCreate|ObjectHasOwnProperty|ObjectEntries|ObjectValues|ObjectGetOwnPropertyNames|ForInEnumerate|ForInHasProperty|GetOwnPropertyKeys|GetOwnPropertyDescriptor|DefineAccessorPropertyUnchecked|DefineDataPropertyInLiteral|CopyDataProperties|LoadGlobalIC|StoreGlobalIC|LoadFromSuper|StoreToSuper|ShrinkNameDictionary|GrowArrayElements|TransitionElementsKind|AddDictionaryProperty|ToFastProperties|CloneObjectIC|SetPrototype|ObjectSetPrototypeOf|JSReceiverGetPrototypeOf|ObjectIsExtensible|SetDataProperties|CreateDataProperty|ReflectGet)", "prop", ""),
    (r"Runtime_(Call|Construct|Apply|Compile|InstallBaselineCode|CompileLazy|CompileOptimized|FunctionBind|NewArgumentsElements|StackGuard|BytecodeBudgetInterrupt|HandleNoHeapWritesInterrupts|NotifyDeoptimized|ObserveNode|DeoptimizeNow|InstallSFICode|InstallMaglevCode|StartMaglevOptimizationJob|ReThrow|TierUp)", "call", ""),
    (r"Runtime_(RegExp|StringReplaceNonGlobalRegExpWithFunction|StringSplit|RegexpExec)", "regex", ""),
    (r"Runtime_(String|NumberToString|InternalizeString|FlattenString|StringToLowerCase|StringToUpperCase|StringCharCodeAt|StringAdd|StringBuilderConcat|StringIndexOf|StringToNumber|StringCompare|StringEqual|StringLessThan|StringSubstring|StringToArray|StringToWellFormed|SymbolDescriptiveString)", "str", ""),
    (r"Runtime_(Map|Set|WeakCollection|ArraySpeciesConstructor|ArrayIncludes|ArrayIndexOf|NormalizeElements|GrowableFixedArray|ArrayIsArray|HasFastPackedElements|TypedArray|ArrayBuffer|OrderedHash|MapGrow|SetGrow|MapShrink|SetShrink|IterableToList|ThrowIteratorResultNotAnObject|CreateIterResultObject|ArrayConstructor|NewArray|ArrayPush|ArraySplice|ArrayPop|ArrayShift|SortArray|PrepareElementsForSort)", "coll", ""),
    (r"Runtime_(Throw|ReThrow|Promise|Async|Await|Generator|ResumeGenerator|ReportMessageFromMicrotask|RunMicrotaskCallback|EnqueueMicrotask|CreateAsyncFromSyncIterator|NewError|NewTypeError|NewRangeError|ErrorCaptureStackTrace|ThrowIteratorError|PerformMicrotaskCheckpoint)", "exc", ""),
    (r"Runtime_(NumberTo|BigInt|Math|DoubleToStringWithRadix|Typeof|OrdinaryHasInstance|ToNumber|ToNumeric|ToBigInt|ToObject|ToPrimitive|InstanceOf|HasInPrototypeChain|StrictEqual|Equal|LessThan|GreaterThan)", "num", ""),
    (r"Runtime_(Json|Date)", "other", ""),
    # GC and allocation in V8's C++
    (r"v8::internal::(Heap::|Scavenger|ScavengerCollector|MarkCompactCollector|MinorMarkSweep|MarkingVisitor|ConcurrentMarking|Sweeper|MarkingBarrier|WriteBarrier|IncrementalMarking|GCTracer|MemoryAllocator|MemoryChunk|PagedSpace|NewSpace|SemiSpace|LargeObjectSpace|Evacuat|RecordMigratedSlot|RememberedSet|SlotSet|TypedSlot|PointersUpdating|LiveObjectVisitor|HeapObjectVisitor|MainMarkingVisitor|YoungGeneration|StoreBuffer|Marking|MarkBit|FullMarking|CppHeap|LocalHeap|HeapAllocator|ArrayBufferSweeper|PretenuringHandler|GlobalHandles::IterateYoung|ScavengeJob|MinorGC|StressConcurrent|ObjectStatsCollector|MarkingWorklists|GCCallbacks|SafepointScope|IsolateSafepoint|.*::Scavenge|.*Collector::|.*Evacuator|ParallelMove|ExternalPointerTable::Sweep|.*MarkingState)", "gc", ""),
    (r"^heap::base::|^cppgc::", "gc", ""),
    (r"v8::internal::(Factory::New|FactoryBase<[^>]*>::New|Factory::Copy|FactoryBase<[^>]*>::Allocate|Factory::Allocate|HeapAllocator::Allocate|MainAllocator|LocalAllocationBuffer|LinearAllocationArea|Factory::CopyFixedArray|FactoryBase<[^>]*>::Copy|SpaceWithLinearArea|ConcurrentAllocator)", "alloc", "T"),
    (r"v8::internal::(RegExp|JSRegExp|RegExpImpl|RegExpMacroAssembler|NativeRegExpMacroAssembler|RegExpCompiler|RegExpParser|RegExpGlobalCache|RegExpStack|RegExpBytecodeGenerator|IrregexpInterpreter|RegExpUtils|RegExpResultsCache|.*StringReplaceGlobalRegExp|.*SearchRegExp)", "regex", ""),
    (r"v8::internal::(OrderedHash|SmallOrderedHash|JSMap|JSSet|JSWeakCollection|EphemeronHashTable|.*ElementsAccessor|FastElementsAccessor|DictionaryElementsAccessor|JSArray::|ArrayList|Runtime_.*Sort|FixedArray::|.*SortState)", "coll", "T"),
    (r"v8::internal::(LookupIterator|Object::GetProperty|Object::SetProperty|JSObject::|Map::|TransitionsAccessor|DescriptorArray|PropertyDictionary|NameDictionary|SwissNameDictionary|GlobalDictionary|KeyAccumulator|FastKeyAccumulator|JSReceiver::|PropertyKey|FeedbackNexus|LoadIC|StoreIC|KeyedLoadIC|KeyedStoreIC|IC::|LoadGlobalIC|StoreGlobalIC|DefineKeyedOwnIC|MapUpdater|PrototypeInfo|JSFunction::GetDerivedMap|Object::AddDataProperty|Object::SetDataProperty|Object::SetPropertyInternal|JSObject::AddProperty|Object::GetPropertyOrElement|Runtime::GetObjectProperty|Runtime::SetObjectProperty|Runtime::HasProperty|Object::ToPropertyKey|Object::GetSimpleHash|Object::GetHash)", "prop", "T"),
    (r"v8::internal::(String::|SeqString|ConsString|SlicedString|ThinString|StringTable|StringHasher|String::Flatten|IncrementalStringBuilder|StringBuilder|StringCharacterStream|StringShape|Utf8|Unibrow|unibrow|Intl::|.*NumberToString|.*DoubleToCString|DoubleToStringConverter|StringToDouble|.*StringToInt|.*FlatStringToBigInt|.*InternalizedString|Name::|.*CompareStrings|.*StringComparator|String::SlowEquals|String::IsEqualTo|String::ComputeAndSetRawHash|.*ToLowerCase|.*ToUpperCase|.*ConvertCase|.*FastAsciiConvert)", "str", "T"),
    (r"v8::internal::(JsonParser|JsonStringifier|JSDate|DateCache|DateParser|JsonParseInternalizer)", "other", ""),
    (r"v8::internal::(Isolate::Throw|Isolate::ReThrow|Isolate::UnwindAndFindHandler|Isolate::CaptureSimpleStackTrace|Isolate::CaptureAndSetErrorStack|ErrorUtils|CallSiteInfo|JSPromise|MicrotaskQueue|Execution::TryRunMicrotasks|JSGeneratorObject|JSAsyncFunctionObject|Isolate::RunPromiseHook|Isolate::ReportPendingMessages|MessageHandler|StackTraceFrameIterator|StackFrameIterator|JSStackFrame|.*FrameSummary)", "exc", ""),
    (r"v8::internal::(Execution::Call|Execution::New|Invoke|Builtins::InvokeApiFunction|FunctionCallbackArguments|.*HandleApiCallHelper|JSFunction::EnsureFeedbackVector|JSFunction::CreateAndAttachFeedbackVector|Compiler::Compile|JSBoundFunction|Accessors::)", "call", ""),
    (r"v8::internal::(BigInt|MutableBigInt|.*Math|ieee754|base::ieee754|.*DoubleToInt|.*NumberToInt|.*Object::ToNumber|Object::ConvertToNumber|Object::ToInt32|Object::ToUint32|Object::Equals|Object::StrictEquals|Object::Compare|Object::TypeOf|Object::InstanceOf|Object::OrdinaryHasInstance|.*FastD2I)", "num", "T"),
    (r"v8::internal::(compiler::|maglev::|baseline::|interpreter::|Parser|PreParser|ParserBase|Scanner|AstValueFactory|.*Compiler|Compiler::|CompilationJob|OptimizingCompileDispatcher|BytecodeGenerator|BytecodeArray|Deserializer|Snapshot|.*Scope::|DeclarationScope|SharedFunctionInfo|Script::|CodeStub|Assembler|MacroAssembler|TurboAssembler|CodeGenerator|Zone|AccountingAllocator|SourcePosition|.*LineEnds|CalculateLineEnds|.*Logger|.*LinuxPerf|CodeEventListener|.*PerfJitLogger|.*PerfBasicLogger|ExistingCodeLogger|.*CodeCreateEvent|LogFile|Deoptimizer|TieringManager|FeedbackVector|ClosureFeedbackCellArray|.*InstructionStream|.*RelocInfo|.*JumpTable)", "other", "T"),
    (r"v8::internal::(Runtime_|Builtin_|Isolate::|Object::|JSObject|JSReceiver|HeapObject|Handle|Tagged)|v8::|node::|uv_|std::|__libc|__GI_|_dl_|\[unknown\]|@libc|@ld-linux|@\[k\]|@libstdc", None, "T"),
]
N_CRE = [(re.compile(r), c, m) for r, c, m in N_RULES]
V2_CRE = [(re.compile(r), c, m) for r, c, m in V2_NAME]
L_CRE = [(re.compile(r), c, m) for r, c, m in V2_LIBC]


def v2_rule(fr, lib):
    """(category or None, mode, is_user) of one v2 frame"""
    fn, _, f = fr.lstrip("~").rpartition("@")
    f = re.sub(r":[0-9?]+$", "", f)
    if f.endswith(".c") and f not in ("tsn2_unwind.c",):                       # the program's C (v2.c / v2p.c)
        m = re.match(r"^([a-z])_([0-9a-f]{16})$", fn)
        if m:
            k, h = m.group(1), m.group(2)
            src = lib["fnfile"].get(h, "")
            if src.startswith("tsn:/lib/js/") or ("/lib/js/" in src and "/node_modules/" not in src): return ("coll", "", False)                # built-ins written in TS (lib/js/array.ts)
            if src.startswith("tsn:/lib/node/") or ("/lib/node/" in src and "/node_modules/" not in src): return ("other", "", False)
            if k == "e": return ("call", "", False)                             # the generic entry: argument adaptation
            if k == "r": return ("exc", "", False)                              # generator / async resume functions
            return (None, "", True)
        if fn == "main": return (None, "", True)
        if fn.startswith("__") or fn in ("_start", "deregister_tm_clones", "frame_dummy"): return ("other", "T", False)
        return (None, "", True)                                                 # other generated functions: user code
    if f.startswith("tsn2") and (f.endswith(".h") or f.endswith(".c")):
        for r, c, m in V2_CRE:
            if r.match(fn): return (c, m, False)
        return (V2_FILE.get(f, "other"), "", False)
    if f == "[k]" or f.startswith("libc") or f.startswith("ld-linux") or f == "[unknown]" or "@plt" in fr or f.startswith("libsudo") or f.startswith("sudo"):
        for r, c, m in L_CRE:
            if r.match(fr): return (c, m, False)
        return ("other", "T", False)
    for r, c, m in L_CRE:
        if r.match(fr): return (c, m, False)
    return ("other", "T", False)


def node_rule(fr, lib):
    s = fr.rsplit("@", 1)[0]
    if fr.endswith("@JIT") and s.startswith("JS:"):
        return (None, "", True)
    for r, c, m in N_CRE:
        if r.search(s) or r.search(fr):
            if c == "user": return (None, "", True)
            return (c, m, False)
    if s.startswith("Builtins_"): return ("other", "", False)
    if fr.endswith("@JIT"): return ("other", "", False)                          # stubs / handlers without a rule
    return ("other", "T", False)


def classify(stack, rule, lib, why=None):
    """category of one stack (leaf first)"""
    trans = None; hit_gc = None; decided = None
    for fr in stack:
        c, m, user = rule(fr, lib)
        if user:
            decided = decided or (trans or "user"); break
        if c in GCSET and m != "T" and hit_gc is None: hit_gc = c
        if c is None: continue
        if m == "T":
            if trans is None or trans == "other": trans = c if c != "other" else (trans or "other")
            continue
        if decided is None: decided = c
    if hit_gc: return hit_gc
    if decided: return decided
    return trans if trans and trans != "other" else "other"


def load(d):
    lib = {"name": os.path.basename(d.rstrip("/")), "fnfile": {}, "fnname": {}}
    t = collections.defaultdict(list)
    if os.path.exists(d + "/times"):
        for l in open(d + "/times"):
            k, r, rc, us = l.split()
            if rc == "0": t[k].append(int(us) / 1000.0)
    lib["times"] = t
    cf = d + "/v2.c.gz"
    if os.path.exists(cf):
        for h, nm, fl in re.findall(r'^TSN2_FNSYM\(([0-9a-f]{16}), "((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)"', gzip.open(cf, "rt", errors="replace").read(), re.M):
            lib["fnfile"][h] = fl; lib["fnname"][h] = nm
    for side in ("v2", "node"):
        st = []
        p = "%s/%s.folded" % (d, side)
        if os.path.exists(p):
            for l in open(p, errors="replace"):
                th, c, s = l.rstrip("\n").split("\t", 2)
                st.append((th, int(c), s.split(";")))
        lib[side] = st
    lib["fail"] = open(d + "/fail.v2").read().split("\n")[0] if os.path.exists(d + "/fail.v2") else ""
    lib["outcmp"] = open(d + "/outcmp").read().strip() if os.path.exists(d + "/outcmp") else ""
    lib["gc"] = node_gc(d + "/gc.txt")
    return lib


def node_gc(p):
    if not os.path.exists(p): return None
    ms = collections.Counter(); n = collections.Counter()
    for m in re.finditer(r"ms: (Scavenge|Mark-Compact|Minor Mark-Sweep)[^\n]*?MB, (?:pooled: [0-9.]+ MB, )?([0-9.]+) / ([0-9.]+) ms", open(p).read()):
        ms[m.group(1)] += float(m.group(2)); n[m.group(1)] += 1
    return {"ms": dict(ms), "n": dict(n)}


def best(xs):
    return min(xs) if xs else None


def noise(xs):
    """|best of the odd runs - best of the even runs| / best"""
    if len(xs) < 2: return None
    a, b = min(xs[0::2]), min(xs[1::2])
    return abs(a - b) / min(a, b)


RULES = {"v2": v2_rule, "node": node_rule}


def placed_in_user(stack):
    """v2: is the leaf's machine code inside a program function (helpers inlined into f_ / main), not an out-of-line runtime
    function? (frames of one address: the inlined ones carry "~", the last of them is the real function)"""
    for fr in stack:
        if fr.startswith("~"): continue
        fn = fr.split("@")[0]
        return bool(re.match(r"^([fer]_[0-9a-f]{16}|main)$", fn))
    return False


def inl_table(dirs):
    print("v2 per category: ms whose code sits inside the program's functions (helpers gcc inlined) / ms in out-of-line runtime code")
    print("Node: JS code (JIT output, its inlined fast paths included) / builtins + C++. 'code' column = v2 inlined total vs Node JS self.")
    print("%-14s %13s  " % ("library", "code v2/node") + " ".join("%14s" % TITLE[k][:14] for k in CATS))
    for d in dirs:
        for x in sorted(glob.glob(d + "/*/")):
            lib = load(x)
            tv, tn = best(lib["times"].get("v2", [])), best(lib["times"].get("node", []))
            if not tv or not tn or not lib["v2"]: continue
            if not any(fr.startswith("~") for th, n, s in lib["v2"][:50] for fr in s): continue   # (folded without the marks)
            ci, co = collections.Counter(), collections.Counter(); tot = 0
            for th, n, s in lib["v2"]:
                if th != "main": continue
                tot += n; c = classify(s, v2_rule, lib)
                (ci if placed_in_user(s) else co)[c] += n
            sn, nn, bn = split(lib, "node")
            code = sum(ci.values()) / tot * tv
            print("%-14s %6.0f/%-6.0f  " % (lib["name"], code, sn.get("user", 0) * tn) + " ".join("%14s" % ("%.0f+%.0f" % (ci[k] / tot * tv, co[k] / tot * tv)) for k in CATS))


def split(lib, side):
    """{category: share of the main thread's samples}, samples, background-thread samples"""
    c = collections.Counter(); tot = 0; bg = 0
    for th, n, s in lib[side]:
        if th != "main": bg += n; continue
        c[classify(s, RULES[side], lib)] += n; tot += n
    return {k: v / tot for k, v in c.items()} if tot else {}, tot, bg


def table(dirs, md):
    libs = []
    for d in dirs:
        for x in sorted(glob.glob(d + "/*/")):
            libs.append(load(x))
    order = ["htmlparser2", "lru-cache", "valibot", "fuse.js", "colord", "yaml", "entities", "minisearch", "marked", "p-queue", "uuid",
             "minimatch", "smol-toml", "date-fns"]
    libs.sort(key=lambda l: (order.index(l["name"]) if l["name"] in order else 99, l["name"]))
    if libs and not any(l["node"] for l in libs):
        return v2only(libs, md)
    rows = []
    for l in libs:
        tv, tn = best(l["times"].get("v2", [])), best(l["times"].get("node", []))
        if not tv or not tn or not l["v2"] or not l["node"]:
            rows.append((l, None)); continue
        sv, nv, bv = split(l, "v2"); sn, nn, bn = split(l, "node")
        rows.append((l, dict(tv=tv, tn=tn, nzv=noise(l["times"]["v2"]), nzn=noise(l["times"]["node"]),
                             v={k: sv.get(k, 0) * tv for k in CATS}, n={k: sn.get(k, 0) * tn for k in CATS}, nv=nv, nn=nn, bv=bv, bn=bn)))
    sep = " | " if md else "  "
    hdr = ["library", "v2 ms", "node ms", "v2/node", "noise v2/node %"] + [TITLE[k] for k in CATS]
    if md:
        print("| " + " | ".join(hdr) + " |"); print("|" + "---|" * len(hdr))
    else:
        print("%-14s %8s %8s %7s %9s " % tuple(hdr[:5]) + " ".join("%15s" % TITLE[k][:15] for k in CATS))
    for l, r in rows:
        if r is None:
            print(("| %s | %s |" if md else "%-14s %s") % (l["name"], l["fail"] or "no data")); continue
        cells = ["%.0f / %.0f" % (r["v"][k], r["n"][k]) for k in CATS]
        nz = "%.1f / %.1f" % (100 * (r["nzv"] or 0), 100 * (r["nzn"] or 0))
        if md: print("| " + " | ".join([l["name"], "%.0f" % r["tv"], "%.0f" % r["tn"], "%.2f" % (r["tv"] / r["tn"]), nz] + cells) + " |")
        else: print("%-14s %8.0f %8.0f %7.2f %9s " % (l["name"], r["tv"], r["tn"], r["tv"] / r["tn"], nz) + " ".join("%15s" % c for c in cells))
    ok = [(l, r) for l, r in rows if r]
    if not ok: return
    # table 2
    g0 = math.exp(sum(math.log(r["tv"] / r["tn"]) for l, r in ok) / len(ok))
    print("\n%d libraries; geomean v2/node %.3f; samples per run: v2 %d..%d, node %d..%d" % (len(ok), g0, min(r["nv"] for l, r in ok), max(r["nv"] for l, r in ok), min(r["nn"] for l, r in ok), max(r["nn"] for l, r in ok)))
    gap = sum(r["tv"] - r["tn"] for l, r in ok)
    if md: print("\n| category | v2 ms (sum) | node ms (sum) | v2 - node ms | share of the ms gap | geomean if v2 = node in this category | geomean if this category were free (both) |\n|---|---|---|---|---|---|---|")
    else: print("%-18s %10s %10s %10s %8s %10s %10s" % ("category", "v2 sum", "node sum", "diff", "share", "geo if =", "geo if 0"))
    for k in CATS:
        sv = sum(r["v"][k] for l, r in ok); sn = sum(r["n"][k] for l, r in ok)
        g1 = math.exp(sum(math.log((r["tv"] - max(0.0, r["v"][k] - r["n"][k])) / r["tn"]) for l, r in ok) / len(ok))
        g2 = math.exp(sum(math.log((r["tv"] - r["v"][k]) / max(1e-9, r["tn"] - r["n"][k])) for l, r in ok) / len(ok))
        if md: print("| %s | %.0f | %.0f | %.0f | %.1f %% | %.3f | %.3f |" % (TITLE[k], sv, sn, sv - sn, 100 * (sv - sn) / gap, g1, g2))
        else: print("%-18s %10.0f %10.0f %10.0f %7.1f%% %10.3f %10.3f" % (TITLE[k], sv, sn, sv - sn, 100 * (sv - sn) / gap, g1, g2))
    # groups of categories at once (the split inside a group is the least comparable part: V8 inlines the fast paths of
    # 1 / 2 / 7 into its JIT code, which counts as 9)
    GROUPS = [("1+2+7+9 compiled code: properties, calls, numbers, user code", ("prop", "call", "num", "user")),
              ("1+7+9", ("prop", "num", "user")),
              ("3a+3b allocation + GC", ("alloc", "gc")),
              ("4+5+6+8 runtime library: strings, RegExp, collections, exc/async", ("str", "regex", "coll", "exc")),
              ("everything but 1+2+7+9", ("alloc", "gc", "str", "regex", "coll", "exc", "other"))]
    print("\ngroups (v2 time of the group replaced by Node's, per library; geomean v2/node):")
    for t, ks in GROUPS:
        g = math.exp(sum(math.log((r["tv"] - max(0.0, sum(r["v"][k] for k in ks) - sum(r["n"][k] for k in ks))) / r["tn"]) for l, r in ok) / len(ok))
        sv = sum(r["v"][k] for l, r in ok for k in ks); sn = sum(r["n"][k] for l, r in ok for k in ks)
        print("  %-70s v2 %6.0f ms, node %6.0f ms, share of gap %5.1f %%, geomean -> %.3f" % (t, sv, sn, 100 * (sv - sn) / gap, g))
    # node gc from --trace-gc, background threads
    print("\nNode --trace-gc (main thread pause ms, all collections) and background-thread CPU (samples -> ms at the sampling rate):")
    for l, r in ok:
        g = l["gc"] or {"ms": {}, "n": {}}
        print("  %-14s trace-gc %s; perf gc+alloc on main %.0f ms; bg threads: v2 %.0f ms, node %.0f ms" % (
            l["name"], ", ".join("%d %s %.1f ms" % (g["n"][k], k, g["ms"][k]) for k in g["ms"]) or "-", r["n"]["gc"] + r["n"]["alloc"], r["bv"] / FREQ * 1000, r["bn"] / FREQ * 1000))


FREQ = float(os.environ.get("FREQ", 4000))


def v2only(libs, md):
    """no Node side (tools/v2-gap.sh --pi with NODE=0): v2's categories, ms and share of the main thread"""
    hdr = ["workload", "v2 ms"] + [TITLE[k] for k in CATS]
    if md:
        print("| " + " | ".join(hdr) + " |"); print("|" + "---|" * len(hdr))
    else:
        print("%-14s %8s " % tuple(hdr[:2]) + " ".join("%15s" % TITLE[k][:15] for k in CATS))
    for l in libs:
        tv = best(l["times"].get("v2", []))
        if not tv or not l["v2"]:
            print(("| %s | %s |" if md else "%-14s %s") % (l["name"], l["fail"] or "no data")); continue
        sv, nv, bv = split(l, "v2")
        cells = ["%.0f (%.0f%%)" % (sv.get(k, 0) * tv, 100 * sv.get(k, 0)) for k in CATS]
        if md: print("| " + " | ".join([l["name"], "%.0f" % tv] + cells) + " |")
        else: print("%-14s %8.0f " % (l["name"], tv) + " ".join("%15s" % c for c in cells))


def cell(dirs, name, cat, side, top):
    for d in dirs:
        p = os.path.join(d, name)
        if os.path.isdir(p): break
    lib = load(p)
    c = collections.Counter(); tot = 0
    for th, n, s in lib[side]:
        if th != "main": continue
        tot += n
        if classify(s, RULES[side], lib) == cat:
            # the decisive frame and the leaf
            key = None
            for fr in s:
                cc, m, user = RULES[side](fr, lib)
                if user or (cc and m != "T"): key = fr; break
            c["%s  <leaf %s>" % (key, s[0]) if key != s[0] else str(key)] += n
    for k, n in c.most_common(top): print("%6.2f%%  %s" % (100.0 * n / tot, k[:220]))


def unknown(dirs, top):
    c = {"v2": collections.Counter(), "node": collections.Counter()}
    for d in dirs:
        for x in glob.glob(d + "/*/"):
            lib = load(x)
            for side in ("v2", "node"):
                tot = sum(n for th, n, s in lib[side] if th == "main") or 1
                for th, n, s in lib[side]:
                    if th != "main": continue
                    if classify(s, RULES[side], lib) != "other": continue
                    k = None
                    for fr in s:
                        cc, m, user = RULES[side](fr, lib)
                        if user or (cc and cc != "other"): break
                        if k is None and not (fr.endswith("@[k]") or "[unknown]" in fr): k = fr
                    c[side]["%s %s" % (lib["name"], k or s[0])] += n / tot
    for side in c:
        print("== " + side)
        for k, n in c[side].most_common(top): print("%6.2f%%  %s" % (100 * n, k[:200]))


def fnname(fr, lib, side):
    """the JS function name of a user-code frame"""
    fn = fr.lstrip("~").rsplit("@", 1)[0]
    if side == "v2":
        m = re.match(r"^[fer]_([0-9a-f]{16})$", fn)
        return (lib["fnname"].get(m.group(1)) or "(anonymous %s)" % m.group(1)[:6]) if m else fn
    m = re.match(r"^JS:[*+^~](\S*)", fn)
    return (m.group(1).lstrip("'") or "(anonymous)") if m else fn


def fntable(dirs, name, top):
    """per JS function: v2 = the samples whose machine code is in its C function (its own code + helpers and callees gcc
    inlined there) | the out-of-line runtime it calls (the first program frame is it); Node = JIT code self | builtins + C++
    called from it"""
    for d in dirs:
        p = os.path.join(d, name)
        if os.path.isdir(p): break
    lib = load(p)
    out = {}
    for side in ("v2", "node"):
        t = best(lib["times"][side]); tot = sum(n for th, n, s in lib[side] if th == "main")
        own, rt = collections.Counter(), collections.Counter()
        for th, n, s in lib[side]:
            if th != "main": continue
            for k, fr in enumerate(s):
                if side == "v2":
                    if fr.startswith("~"): continue
                    if re.match(r"^([fer]_[0-9a-f]{16}|main)@", fr):
                        (own if k == 0 or all(x.startswith("~") for x in s[:k]) else rt)[fnname(fr, lib, side)] += n
                        break
                else:
                    if fr.startswith("JS:"):
                        (own if k == 0 else rt)[fnname(fr, lib, side)] += n
                        break
        out[side] = ({k: v * t / tot for k, v in own.items()}, {k: v * t / tot for k, v in rt.items()})
    names = set(out["v2"][0]) | set(out["v2"][1]) | set(out["node"][0]) | set(out["node"][1])
    rows = sorted(names, key=lambda k: -(out["v2"][0].get(k, 0) + out["v2"][1].get(k, 0) + out["node"][0].get(k, 0)))
    print("%-36s %10s %10s %10s %10s" % ("function", "v2 code", "v2 rt", "node JIT", "node bltn"))
    for k in rows[:top]:
        print("%-36s %10.1f %10.1f %10.1f %10.1f" % (k[:36], out["v2"][0].get(k, 0), out["v2"][1].get(k, 0), out["node"][0].get(k, 0), out["node"][1].get(k, 0)))


def topfns(dirs, name, side, top):
    for d in dirs:
        p = os.path.join(d, name)
        if os.path.isdir(p): break
    lib = load(p); tv = best(lib["times"].get(side, []))
    c = collections.Counter(); tot = 0
    for th, n, s in lib[side]:
        if th != "main": continue
        tot += n
        if classify(s, RULES[side], lib) != "user": continue
        for fr in s:
            cc, m, user = RULES[side](fr, lib)
            if user: c[fr] += n; break
    for k, n in c.most_common(top):
        fn = k.rsplit("@", 1)[0]; mm = re.match(r"^[a-z]_([0-9a-f]{16})$", fn)
        js = lib["fnname"].get(mm.group(1), "") if mm else ""
        print("%6.2f%% %8.1f ms  %s %s" % (100.0 * n / tot, tv * n / tot, k[:150], js))


if __name__ == "__main__":
    a = sys.argv[1:]
    opt = {}
    dirs = []
    i = 0
    while i < len(a):
        if a[i] in ("--lib", "--cat", "--side", "--top", "--fn"): opt[a[i]] = a[i + 1]; i += 2
        elif a[i].startswith("--"): opt[a[i]] = True; i += 1
        else: dirs.append(a[i]); i += 1
    top = int(os.environ.get("TOP", 40))
    if "--unknown" in opt: unknown(dirs, top)
    elif "--inl" in opt: inl_table(dirs)
    elif "--fn" in opt: fntable(dirs, opt["--fn"], top)
    elif "--top" in opt: topfns(dirs, opt["--top"], opt.get("--side", "v2"), top)
    elif "--lib" in opt: cell(dirs, opt["--lib"], opt["--cat"], opt.get("--side", "v2"), top)
    else: table(dirs, "--md" in opt)
