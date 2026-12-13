// tsn2_rt.c — the runtime's one translation unit for multi-unit programs (rt/tsn2_linkage.h): every runtime function
// once, the runtime's state, its registrations. Compile with -DTSN2_MULTI -DTSN2_RT_IMPL; the program's units with -DTSN2_MULTI.
#include "tsn2.h"
#include "tsn2_node.h"
