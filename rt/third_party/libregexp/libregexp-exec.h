/* tsn: body of the backtracking interpreter, included once per subject width
   (LRE_EXEC_NAME / LRE_CBUF_TYPE) from libregexp.c; generated from the original
   lre_exec_backtrack: every `break` that ends an opcode became LRE_NEXT()
   (threaded dispatch), every `case` got a label for the dispatch table. */
static no_inline intptr_t LRE_EXEC_NAME(REExecContext *s, uint8_t **capture,
                                   const uint8_t *pc, const uint8_t *cptr)
{
    int opcode;
    int cbuf_type;
    uint32_t val, c, idx;
    const uint8_t *cbuf_end;
    StackElem *sp, *bp, *stack_end;
#ifdef DUMP_EXEC
    const uint8_t *pc_start = pc; /* TEST */
#endif
    cbuf_type = LRE_CBUF_TYPE;
    cbuf_end = s->cbuf_end;
    const LREFirstSet **fat = s->fat; /* tsn: split / range / lookahead filters */
    const uint8_t *star_op = NULL, *star_start = NULL; /* tsn: star_f / plus_f */
    const uint8_t *pc_base = s->pc_base;

    sp = s->stack_buf;
    bp = s->stack_buf;
    stack_end = s->stack_buf + s->stack_size;
    
#define CHECK_STACK_SPACE(n)                            \
    if (unlikely((stack_end - sp) < (n))) {             \
        size_t saved_sp = sp - s->stack_buf;            \
        size_t saved_bp = bp - s->stack_buf;            \
        if (stack_realloc(s, sp - s->stack_buf + (n)))  \
            return LRE_RET_MEMORY_ERROR;                \
        stack_end = s->stack_buf + s->stack_size;       \
        sp = s->stack_buf + saved_sp;                   \
        bp = s->stack_buf + saved_bp;                   \
    }

    /* XXX: could test if the value was saved to reduce the stack size
       but slower */
/* tsn: without a saved state (bp at the bottom) a failure returns 0 at once and the undo
   information is never read: only set the value. Else push (idx, old value) for the undo */
#define SAVE_CAPTURE(idx, value)                        \
    {                                                   \
        if (bp != s->stack_buf) {                       \
            CHECK_STACK_SPACE(2);                       \
            sp[0].val = idx;                            \
            sp[1].ptr = capture[idx];                   \
            sp += 2;                                    \
        }                                               \
        capture[idx] = (value);                         \
    }

    /* avoid saving the previous value if already saved. tsn: looked for among the last 16
       undo entries only (a second entry for idx is harmless: the undo restores the oldest
       value last); the walk back to bp made loops that save no state per iteration quadratic */
#define SAVE_CAPTURE_CHECK(idx, value)                  \
    {                                                   \
        StackElem *sp1;                                 \
        int left = 16;                                  \
        sp1 = sp;                                       \
        while (bp != s->stack_buf) {                    \
            if (sp1 > bp && left-- > 0) {               \
                if (sp1[-2].val == idx)                 \
                    break;                              \
                sp1 -= 2;                               \
            } else {                                    \
                CHECK_STACK_SPACE(2);                   \
                sp[0].val = idx;                        \
                sp[1].ptr = capture[idx];               \
                sp += 2;                                \
                break;                                  \
            }                                           \
        }                                               \
        capture[idx] = (value);                         \
    }


#ifdef DUMP_EXEC
    printf("%5s %5s %5s %5s %s\n", "PC", "CP", "BP", "SP", "OPCODE");
#endif    
    /* tsn: threaded dispatch: each opcode jumps straight to the next one's code */
#define LRE_NEXT() do { opcode = *pc++; goto *lre_disp[opcode]; } while (0)
    static const void *const lre_disp[256] = {
        [REOP_match] = &&op_REOP_match,
        [REOP_lookahead_match] = &&op_REOP_lookahead_match,
        [REOP_negative_lookahead_match] = &&op_REOP_negative_lookahead_match,
        [REOP_char32] = &&op_REOP_char32,
        [REOP_char32_i] = &&op_REOP_char32_i,
        [REOP_char] = &&op_REOP_char,
        [REOP_char_i] = &&op_REOP_char_i,
        [REOP_split_goto_first_f] = &&op_REOP_split_goto_first_f,
        [REOP_split_next_first_f] = &&op_REOP_split_next_first_f,
        [REOP_split_goto_first] = &&op_REOP_split_goto_first,
        [REOP_split_next_first] = &&op_REOP_split_next_first,
        [REOP_lookahead_f] = &&op_REOP_lookahead_f,
        [REOP_negative_lookahead_f] = &&op_REOP_negative_lookahead_f,
        [REOP_lookahead] = &&op_REOP_lookahead,
        [REOP_negative_lookahead] = &&op_REOP_negative_lookahead,
        [REOP_goto] = &&op_REOP_goto,
        [REOP_line_start] = &&op_REOP_line_start,
        [REOP_line_start_m] = &&op_REOP_line_start_m,
        [REOP_line_end] = &&op_REOP_line_end,
        [REOP_line_end_m] = &&op_REOP_line_end_m,
        [REOP_dot] = &&op_REOP_dot,
        [REOP_any] = &&op_REOP_any,
        [REOP_space] = &&op_REOP_space,
        [REOP_not_space] = &&op_REOP_not_space,
        [REOP_save_start] = &&op_REOP_save_start,
        [REOP_save_end] = &&op_REOP_save_end,
        [REOP_save_reset] = &&op_REOP_save_reset,
        [REOP_set_i32] = &&op_REOP_set_i32,
        [REOP_loop] = &&op_REOP_loop,
        [REOP_loop_split_goto_first] = &&op_REOP_loop_split_goto_first,
        [REOP_loop_split_next_first] = &&op_REOP_loop_split_next_first,
        [REOP_loop_check_adv_split_goto_first] = &&op_REOP_loop_check_adv_split_goto_first,
        [REOP_loop_check_adv_split_next_first] = &&op_REOP_loop_check_adv_split_next_first,
        [REOP_set_char_pos] = &&op_REOP_set_char_pos,
        [REOP_check_advance] = &&op_REOP_check_advance,
        [REOP_word_boundary] = &&op_REOP_word_boundary,
        [REOP_word_boundary_i] = &&op_REOP_word_boundary_i,
        [REOP_not_word_boundary] = &&op_REOP_not_word_boundary,
        [REOP_not_word_boundary_i] = &&op_REOP_not_word_boundary_i,
        [REOP_back_reference] = &&op_REOP_back_reference,
        [REOP_back_reference_i] = &&op_REOP_back_reference_i,
        [REOP_backward_back_reference] = &&op_REOP_backward_back_reference,
        [REOP_backward_back_reference_i] = &&op_REOP_backward_back_reference_i,
        [REOP_range_f] = &&op_REOP_range_f,
        [REOP_range] = &&op_REOP_range,
        [REOP_range_i] = &&op_REOP_range_i,
        [REOP_range32] = &&op_REOP_range32,
        [REOP_range32_i] = &&op_REOP_range32_i,
        [REOP_prev] = &&op_REOP_prev,
        [REOP_star_f] = &&op_REOP_star_f,
        [REOP_plus_f] = &&op_REOP_plus_f,
        [REOP_lazy_f] = &&op_REOP_lazy_f,
        [REOP_lazyp_f] = &&op_REOP_lazyp_f,
    };
    for(;;) {
        opcode = *pc++;
#ifdef DUMP_EXEC
        printf("%5ld %5ld %5ld %5ld %s\n",
               pc - 1 - pc_start,
               cbuf_type == 0 ? cptr - s->cbuf : (cptr - s->cbuf) / 2,
               bp - s->stack_buf,
               sp - s->stack_buf,
               reopcode_info[opcode].name);
#endif        
        switch(opcode) {
        case REOP_match: op_REOP_match:
            return 1;
        no_match:
            for(;;) {
                REExecStateEnum type;
                if (bp == s->stack_buf)
                    return 0;
                /* undo the modifications to capture[] */
                while (sp > bp) {
                    capture[sp[-2].val] = sp[-1].ptr;
                    sp -= 2;
                }
                
                pc = sp[-3].ptr;
                cptr = sp[-2].ptr;
                type = sp[-1].bp.type;
                bp = s->stack_buf + sp[-1].bp.val;
                sp -= 3;
                if (type == RE_EXEC_STATE_STAR) {
                    /* tsn: give back one more character of a star_f / plus_f loop */
                    intptr_t w = sp[0].val;
                    star_start = sp[1].ptr;
                    star_op = pc_base + (w >> 32);
                    cptr = s->cbuf + (uint32_t)w;
                    if (cptr <= star_start)
                        continue;
                    PREV_CHAR(cptr, s->cbuf, cbuf_type);
                    if (cptr < star_start)
                        continue;
                    goto star_try;
                }
                if (type == RE_EXEC_STATE_LAZY) {
                    /* tsn: take one more character in a lazy_f / lazyp_f loop (it was checked when the state was made) */
                    intptr_t w = sp[0].val;
                    star_op = pc_base + (w >> 32);
                    cptr = s->cbuf + (uint32_t)w;
                    GET_CHAR(c, cptr, cbuf_end, cbuf_type);
                    goto lazy_try;
                }
                if (type != RE_EXEC_STATE_LOOKAHEAD)
                    break;
            }
            if (lre_poll_timeout(s))
                return LRE_RET_TIMEOUT;
            LRE_NEXT();
        case REOP_star_f: op_REOP_star_f:
        case REOP_plus_f: op_REOP_plus_f:
            {
                /* tsn: a greedy loop over one character test (lre_make_loops): match as many as there are, then
                   try what follows from the last place back to the loop's start, only where it can start */
                const LREFirstSet *fs;
                const uint8_t *atom;
                star_op = pc - 1;
                fs = fat[star_op - pc_base];
                val = get_u32(pc);
                atom = opcode == REOP_star_f ? pc + 4 : pc + 4 + (int)val;
                star_start = cptr;
                if (cbuf_type == 0) {
                    const uint8_t *q = cptr, *e = cbuf_end;
                    while (q < e && ((fs->lbits[*q >> 6] >> (*q & 63)) & 1))
                        q++;
                    cptr = q;
                } else {
                    while (cptr < cbuf_end) {
                        const uint8_t *q = cptr;
                        GET_CHAR(c, q, cbuf_end, cbuf_type);
                        if (c < 256 ? !((fs->lbits[c >> 6] >> (c & 63)) & 1) : lre_atom1(atom, c, s->is_unicode) <= 0)
                            break;
                        cptr = q;
                    }
                }
                if (fs->poss) {
                    pc = opcode == REOP_star_f ? pc + 4 + (int)val : pc + 4;
                    LRE_NEXT();
                }
            }
        star_try:
            {
                /* the places from cptr back to star_start where what follows can start: the first one is tried now,
                   a state for the next ones */
                const LREFirstSet *fs = fat[star_op - pc_base];
                for (;;) {
                    int ok;
                    if (!fs->alt_ok)
                        break;
                    if (cptr < cbuf_end) {
                        PEEK_CHAR(c, cptr, cbuf_end, cbuf_type);
                        ok = c < 128 ? (int)((fs->abits[c >> 6] >> (c & 63)) & 1) : fs->ahi;
                    } else {
                        ok = fs->aat_end;
                    }
                    if (ok)
                        break;
                    if (cptr <= star_start)
                        goto no_match;
                    PREV_CHAR(cptr, s->cbuf, cbuf_type);
                    if (cptr < star_start)
                        goto no_match;
                }
                if (cptr > star_start) {
                    CHECK_STACK_SPACE(3);
                    sp[0].val = ((intptr_t)(star_op - pc_base) << 32) | (intptr_t)(uint32_t)(cptr - s->cbuf);
                    sp[1].ptr = (uint8_t *)star_start;
                    sp[2].bp.val = bp - s->stack_buf;
                    sp[2].bp.type = RE_EXEC_STATE_STAR;
                    sp += 3;
                    bp = sp;
                }
                val = get_u32(star_op + 1);
                pc = *star_op == REOP_star_f ? star_op + 5 + (int)val : star_op + 5;
            }
            LRE_NEXT();
        case REOP_lazy_f: op_REOP_lazy_f:
        case REOP_lazyp_f: op_REOP_lazyp_f:
            star_op = pc - 1;
        lazy_try:
            {
                /* tsn: a lazy loop over one character test (lre_make_loops): go on to the first place where what follows
                   can start, a state there for one more character */
                const LREFirstSet *fs = fat[star_op - pc_base];
                const uint8_t *q;
                val = get_u32(star_op + 1);
                const uint8_t *atom = *star_op == REOP_lazy_f ? star_op + 5 : star_op + 5 + (int)val;
                for (;;) {
                    int ok;
                    if (!fs->pref_ok)
                        ok = 1;
                    else if (cptr < cbuf_end) {
                        PEEK_CHAR(c, cptr, cbuf_end, cbuf_type);
                        ok = c < 128 ? (int)((fs->bits[c >> 6] >> (c & 63)) & 1) : fs->hi;
                    } else {
                        ok = fs->at_end;
                    }
                    if (ok)
                        break;
                    if (cptr >= cbuf_end)
                        goto no_match;
                    q = cptr;
                    GET_CHAR(c, q, cbuf_end, cbuf_type);
                    if (c < 256 ? !((fs->lbits[c >> 6] >> (c & 63)) & 1) : lre_atom1(atom, c, s->is_unicode) <= 0)
                        goto no_match;
                    cptr = q;
                }
                if (cptr < cbuf_end) {
                    q = cptr;
                    GET_CHAR(c, q, cbuf_end, cbuf_type);
                    if (c < 256 ? ((fs->lbits[c >> 6] >> (c & 63)) & 1) : lre_atom1(atom, c, s->is_unicode) > 0) {
                        CHECK_STACK_SPACE(3);
                        sp[0].val = ((intptr_t)(star_op - pc_base) << 32) | (intptr_t)(uint32_t)(cptr - s->cbuf);
                        sp[1].ptr = NULL;
                        sp[2].bp.val = bp - s->stack_buf;
                        sp[2].bp.type = RE_EXEC_STATE_LAZY;
                        sp += 3;
                        bp = sp;
                    }
                }
                pc = *star_op == REOP_lazy_f ? star_op + 5 + (int)val : star_op + 5;
            }
            LRE_NEXT();
        case REOP_lookahead_match: op_REOP_lookahead_match:
            /* pop all the saved states until reaching the start of
               the lookahead and keep the updated captures and
               variables and the corresponding undo info. */
            {
                StackElem *sp1, *sp_top, *next_sp;
                REExecStateEnum type;

                sp_top = sp;
                for(;;) {
                    sp1 = sp;
                    sp = bp;
                    pc = sp[-3].ptr;
                    cptr = sp[-2].ptr;
                    type = sp[-1].bp.type;
                    bp = s->stack_buf + sp[-1].bp.val;
                    sp[-1].ptr = (void *)sp1; /* save the next value for the copy step */
                    sp -= 3;
                    if (type == RE_EXEC_STATE_LOOKAHEAD)
                        break;
                }
                if (sp != s->stack_buf) {
                    /* keep the undo info if there is a saved state */
                    sp1 = sp;
                    while (sp1 < sp_top) {
                        next_sp = (void *)sp1[2].ptr;
                        sp1 += 3;
                        while (sp1 < next_sp)
                            *sp++ = *sp1++;
                    }
                }
            }
            LRE_NEXT();
        case REOP_negative_lookahead_match: op_REOP_negative_lookahead_match:
            /* pop all the saved states until reaching start of the negative lookahead */
            for(;;) {
                REExecStateEnum type;
                type = bp[-1].bp.type;
                /* undo the modifications to capture[] */
                while (sp > bp) {
                    capture[sp[-2].val] = sp[-1].ptr;
                    sp -= 2;
                }
                pc = sp[-3].ptr;
                cptr = sp[-2].ptr;
                type = sp[-1].bp.type;
                bp = s->stack_buf + sp[-1].bp.val;
                sp -= 3;
                if (type == RE_EXEC_STATE_NEGATIVE_LOOKAHEAD)
                    break;
            }
            goto no_match;
        case REOP_char32: op_REOP_char32:
        case REOP_char32_i: op_REOP_char32_i:
            val = get_u32(pc);
            pc += 4;
            goto test_char;
        case REOP_char: op_REOP_char:
        case REOP_char_i: op_REOP_char_i:
            val = get_u16(pc);
            pc += 2;
        test_char:
            if (cptr >= cbuf_end)
                goto no_match;
            GET_CHAR(c, cptr, cbuf_end, cbuf_type);
            if (opcode == REOP_char_i || opcode == REOP_char32_i) {
                c = lre_canon_fast(c, s->is_unicode);
            }
            if (val != c)
                goto no_match;
            LRE_NEXT();
        case REOP_split_goto_first_f: op_REOP_split_goto_first_f:
        case REOP_split_next_first_f: op_REOP_split_next_first_f:
            {
                /* tsn: the preferred branch can only start with a character of
                   this set (at_end: or it can succeed at the end of the input):
                   otherwise go straight to the other branch without pushing a state */
                const LREFirstSet *fs = fat[pc - 1 - pc_base];
                int ok, aok;
                if (cptr < cbuf_end) {
                    PEEK_CHAR(c, cptr, cbuf_end, cbuf_type);
                    if (fs->skip && c < 128) {
                        /* tsn: the head of a chain of alternatives (lre_make_skips): straight to the split that
                           does something at this character */
                        const uint8_t *t = pc_base + fs->skip[c];
                        if (t != pc - 1) {
                            pc = t;
                            LRE_NEXT();
                        }
                    }
                    ok = !fs->pref_ok || (c < 128 ? (int)((fs->bits[c >> 6] >> (c & 63)) & 1) : fs->hi);
                    aok = !fs->alt_ok || (c < 128 ? (int)((fs->abits[c >> 6] >> (c & 63)) & 1) : fs->ahi);
                } else {
                    ok = !fs->pref_ok || fs->at_end;
                    aok = !fs->alt_ok || fs->aat_end;
                }
                if (!ok) {
                    val = get_u32(pc);
                    pc += 4;
                    if (opcode == REOP_split_next_first_f)
                        pc += (int)val;
                    LRE_NEXT();
                }
                if (!aok) {
                    /* tsn: the other branch cannot start here either: it would fail on its
                       first step after backtracking, so take the preferred branch without a state */
                    val = get_u32(pc);
                    pc += 4;
                    if (opcode == REOP_split_goto_first_f)
                        pc += (int)val;
                    LRE_NEXT();
                }
                opcode = opcode - REOP_split_goto_first_f + REOP_split_goto_first;
            }
            goto split_common;
        case REOP_split_goto_first: op_REOP_split_goto_first:
        case REOP_split_next_first: op_REOP_split_next_first:
        split_common:
            {
                const uint8_t *pc1;

                val = get_u32(pc);
                pc += 4;
                if (opcode == REOP_split_next_first) {
                    pc1 = pc + (int)val;
                } else {
                    pc1 = pc;
                    pc = pc + (int)val;
                }
                CHECK_STACK_SPACE(3);
                sp[0].ptr = (uint8_t *)pc1;
                sp[1].ptr = (uint8_t *)cptr;
                sp[2].bp.val = bp - s->stack_buf;
                sp[2].bp.type = RE_EXEC_STATE_SPLIT;
                sp += 3;
                bp = sp;
            }
            LRE_NEXT();
        case REOP_lookahead_f: op_REOP_lookahead_f:
        case REOP_negative_lookahead_f: op_REOP_negative_lookahead_f:
            {
                /* tsn: the body cannot start here: a positive lookahead
                   fails, a negative one succeeds, without running the body */
                const LREFirstSet *fs = fat[pc - 1 - pc_base];
                int ok;
                if (cptr < cbuf_end) {
                    PEEK_CHAR(c, cptr, cbuf_end, cbuf_type);
                    ok = c < 128 ? (int)((fs->bits[c >> 6] >> (c & 63)) & 1) : fs->hi;
                } else {
                    ok = fs->at_end;
                }
                if (!ok) {
                    if (opcode == REOP_lookahead_f)
                        goto no_match;
                    val = get_u32(pc);
                    pc += 4 + (int)val;
                    LRE_NEXT();
                }
                opcode = opcode - REOP_lookahead_f + REOP_lookahead;
            }
            /* fall through */
        case REOP_lookahead: op_REOP_lookahead:
        case REOP_negative_lookahead: op_REOP_negative_lookahead:
            val = get_u32(pc);
            pc += 4;
            CHECK_STACK_SPACE(3);
            sp[0].ptr = (uint8_t *)(pc + (int)val);
            sp[1].ptr = (uint8_t *)cptr;
            sp[2].bp.val = bp - s->stack_buf;
            sp[2].bp.type = RE_EXEC_STATE_LOOKAHEAD + opcode - REOP_lookahead;
            sp += 3;
            bp = sp;
            LRE_NEXT();
        case REOP_goto: op_REOP_goto:
            val = get_u32(pc);
            pc += 4 + (int)val;
            if (lre_poll_timeout(s))
                return LRE_RET_TIMEOUT;
            LRE_NEXT();
        case REOP_line_start: op_REOP_line_start:
        case REOP_line_start_m: op_REOP_line_start_m:
            if (cptr == s->cbuf)
                LRE_NEXT();
            if (opcode == REOP_line_start)
                goto no_match;
            PEEK_PREV_CHAR(c, cptr, s->cbuf, cbuf_type);
            if (!is_line_terminator(c))
                goto no_match;
            LRE_NEXT();
        case REOP_line_end: op_REOP_line_end:
        case REOP_line_end_m: op_REOP_line_end_m:
            if (cptr == cbuf_end)
                LRE_NEXT();
            if (opcode == REOP_line_end)
                goto no_match;
            PEEK_CHAR(c, cptr, cbuf_end, cbuf_type);
            if (!is_line_terminator(c))
                goto no_match;
            LRE_NEXT();
        case REOP_dot: op_REOP_dot:
            if (cptr == cbuf_end)
                goto no_match;
            GET_CHAR(c, cptr, cbuf_end, cbuf_type);
            if (is_line_terminator(c))
                goto no_match;
            LRE_NEXT();
        case REOP_any: op_REOP_any:
            if (cptr == cbuf_end)
                goto no_match;
            GET_CHAR(c, cptr, cbuf_end, cbuf_type);
            LRE_NEXT();
        case REOP_space: op_REOP_space:
            if (cptr == cbuf_end)
                goto no_match;
            GET_CHAR(c, cptr, cbuf_end, cbuf_type);
            if (!lre_is_space(c))
                goto no_match;
            LRE_NEXT();
        case REOP_not_space: op_REOP_not_space:
            if (cptr == cbuf_end)
                goto no_match;
            GET_CHAR(c, cptr, cbuf_end, cbuf_type);
            if (lre_is_space(c))
                goto no_match;
            LRE_NEXT();
        case REOP_save_start: op_REOP_save_start:
        case REOP_save_end: op_REOP_save_end:
            val = *pc++;
            assert(val < s->capture_count);
            idx = 2 * val + opcode - REOP_save_start;
            SAVE_CAPTURE(idx, (uint8_t *)cptr);
            LRE_NEXT();
        case REOP_save_reset: op_REOP_save_reset:
            {
                uint32_t val2;
                val = pc[0];
                val2 = pc[1];
                pc += 2;
                assert(val2 < s->capture_count);
                CHECK_STACK_SPACE(2 * (val2 - val + 1));
                while (val <= val2) {
                    idx = 2 * val;
                    SAVE_CAPTURE(idx, NULL);
                    idx = 2 * val + 1;
                    SAVE_CAPTURE(idx, NULL);
                    val++;
                }
            }
            LRE_NEXT();
        case REOP_set_i32: op_REOP_set_i32:
            idx = 2 * s->capture_count + pc[0];
            val = get_u32(pc + 1);
            pc += 5;
            SAVE_CAPTURE_CHECK(idx, (void *)(uintptr_t)val);
            LRE_NEXT();
        case REOP_loop: op_REOP_loop:
            {
                uint32_t val2;
                idx = 2 * s->capture_count + pc[0];
                val = get_u32(pc + 1);
                pc += 5;

                val2 = (uintptr_t)capture[idx] - 1;
                SAVE_CAPTURE_CHECK(idx, (void *)(uintptr_t)val2);
                if (val2 != 0) {
                    pc += (int)val;
                    if (lre_poll_timeout(s))
                        return LRE_RET_TIMEOUT;
                }
            }
            LRE_NEXT();
        case REOP_loop_split_goto_first: op_REOP_loop_split_goto_first:
        case REOP_loop_split_next_first: op_REOP_loop_split_next_first:
        case REOP_loop_check_adv_split_goto_first: op_REOP_loop_check_adv_split_goto_first:
        case REOP_loop_check_adv_split_next_first: op_REOP_loop_check_adv_split_next_first:
            {
                const uint8_t *pc1;
                uint32_t val2, limit;
                idx = 2 * s->capture_count + pc[0];
                limit = get_u32(pc + 1);
                val = get_u32(pc + 5);
                pc += 9;

                /* decrement the counter */
                val2 = (uintptr_t)capture[idx] - 1;
                SAVE_CAPTURE_CHECK(idx, (void *)(uintptr_t)val2);

                if (val2 > limit) {
                    /* normal loop if counter > limit */
                    pc += (int)val;
                    if (lre_poll_timeout(s))
                        return LRE_RET_TIMEOUT;
                } else {
                    /* check advance */
                    if ((opcode == REOP_loop_check_adv_split_goto_first ||
                         opcode == REOP_loop_check_adv_split_next_first) &&
                        capture[idx + 1] == cptr &&
                        val2 != limit) {
                        goto no_match;
                    }
                    
                    /* otherwise conditional split */
                    if (val2 != 0) {
                        if (opcode == REOP_loop_split_next_first ||
                            opcode == REOP_loop_check_adv_split_next_first) {
                            pc1 = pc + (int)val;
                        } else {
                            pc1 = pc;
                            pc = pc + (int)val;
                        }
                        CHECK_STACK_SPACE(3);
                        sp[0].ptr = (uint8_t *)pc1;
                        sp[1].ptr = (uint8_t *)cptr;
                        sp[2].bp.val = bp - s->stack_buf;
                        sp[2].bp.type = RE_EXEC_STATE_SPLIT;
                        sp += 3;
                        bp = sp;
                    }
                }
            }
            LRE_NEXT();
        case REOP_set_char_pos: op_REOP_set_char_pos:
            idx = 2 * s->capture_count + pc[0];
            pc++;
            SAVE_CAPTURE_CHECK(idx, (uint8_t *)cptr);
            LRE_NEXT();
        case REOP_check_advance: op_REOP_check_advance:
            idx = 2 * s->capture_count + pc[0];
            pc++;
            if (capture[idx] == cptr)
                goto no_match;
            LRE_NEXT();
        case REOP_word_boundary: op_REOP_word_boundary:
        case REOP_word_boundary_i: op_REOP_word_boundary_i:
        case REOP_not_word_boundary: op_REOP_not_word_boundary:
        case REOP_not_word_boundary_i: op_REOP_not_word_boundary_i:
            {
                BOOL v1, v2;
                int ignore_case = (opcode == REOP_word_boundary_i || opcode == REOP_not_word_boundary_i);
                BOOL is_boundary = (opcode == REOP_word_boundary || opcode == REOP_word_boundary_i);
                /* char before */
                if (cptr == s->cbuf) {
                    v1 = FALSE;
                } else {
                    PEEK_PREV_CHAR(c, cptr, s->cbuf, cbuf_type);
                    if (c < 256) {
                        v1 = (lre_is_word_byte(c) != 0);
                    } else {
                        v1 = ignore_case && (c == 0x017f || c == 0x212a);
                    }
                }
                /* current char */
                if (cptr >= cbuf_end) {
                    v2 = FALSE;
                } else {
                    PEEK_CHAR(c, cptr, cbuf_end, cbuf_type);
                    if (c < 256) {
                        v2 = (lre_is_word_byte(c) != 0);
                    } else {
                        v2 = ignore_case && (c == 0x017f || c == 0x212a);
                    }
                }
                if (v1 ^ v2 ^ is_boundary)
                    goto no_match;
            }
            LRE_NEXT();
        case REOP_back_reference: op_REOP_back_reference:
        case REOP_back_reference_i: op_REOP_back_reference_i:
        case REOP_backward_back_reference: op_REOP_backward_back_reference:
        case REOP_backward_back_reference_i: op_REOP_backward_back_reference_i:
            {
                const uint8_t *cptr1, *cptr1_end, *cptr1_start;
                const uint8_t *pc1;
                uint32_t c1, c2;
                int i, n;

                n = *pc++;
                pc1 = pc;
                pc += n;

                for(i = 0; i < n; i++) {
                    val = pc1[i];
                    if (val >= s->capture_count)
                        goto no_match;
                    cptr1_start = capture[2 * val];
                    cptr1_end = capture[2 * val + 1];
                    /* test the first not empty capture */
                    if (cptr1_start && cptr1_end) {
                        if (opcode == REOP_back_reference ||
                            opcode == REOP_back_reference_i) {
                            cptr1 = cptr1_start;
                            while (cptr1 < cptr1_end) {
                                if (cptr >= cbuf_end)
                                    goto no_match;
                                GET_CHAR(c1, cptr1, cptr1_end, cbuf_type);
                                GET_CHAR(c2, cptr, cbuf_end, cbuf_type);
                                if (opcode == REOP_back_reference_i) {
                                    c1 = lre_canon_fast(c1, s->is_unicode);
                                    c2 = lre_canon_fast(c2, s->is_unicode);
                                }
                                if (c1 != c2)
                                    goto no_match;
                            }
                        } else {
                            cptr1 = cptr1_end;
                            while (cptr1 > cptr1_start) {
                                if (cptr == s->cbuf)
                                    goto no_match;
                                GET_PREV_CHAR(c1, cptr1, cptr1_start, cbuf_type);
                                GET_PREV_CHAR(c2, cptr, s->cbuf, cbuf_type);
                                if (opcode == REOP_backward_back_reference_i) {
                                    c1 = lre_canon_fast(c1, s->is_unicode);
                                    c2 = lre_canon_fast(c2, s->is_unicode);
                                }
                                if (c1 != c2)
                                    goto no_match;
                            }
                        }
                        break;
                    }
                }
            }
            LRE_NEXT();
        case REOP_range_f: op_REOP_range_f:
            /* tsn: ASCII characters are looked up in the bitmap; others fall
               through to the binary search over the ranges */
            if (cptr >= cbuf_end)
                goto no_match;
            {
                const LREFirstSet *fs = fat[pc - 1 - pc_base];
                PEEK_CHAR(c, cptr, cbuf_end, cbuf_type);
                if (c < 128) {
                    if (!((fs->bits[c >> 6] >> (c & 63)) & 1))
                        goto no_match;
                    cptr += (cbuf_type == 0 || cbuf_type >= 3) ? 1 : 2; /* tsn: an ASCII char is one byte in WTF-8 */
                    pc += 2 + 4 * get_u16(pc);
                    LRE_NEXT();
                }
            }
            /* fall through */
        case REOP_range: op_REOP_range:
        case REOP_range_i: op_REOP_range_i:
            {
                int n;
                uint32_t low, high, idx_min, idx_max, idx;

                n = get_u16(pc); /* n must be >= 1 */
                pc += 2;
                if (cptr >= cbuf_end)
                    goto no_match;
                GET_CHAR(c, cptr, cbuf_end, cbuf_type);
                if (opcode == REOP_range_i) {
                    c = lre_canon_fast(c, s->is_unicode);
                }
                idx_min = 0;
                low = get_u16(pc + 0 * 4);
                if (c < low)
                    goto no_match;
                idx_max = n - 1;
                high = get_u16(pc + idx_max * 4 + 2);
                /* 0xffff in for last value means +infinity */
                if (unlikely(c >= 0xffff) && high == 0xffff)
                    goto range_match;
                if (c > high)
                    goto no_match;
                while (idx_min <= idx_max) {
                    idx = (idx_min + idx_max) / 2;
                    low = get_u16(pc + idx * 4);
                    high = get_u16(pc + idx * 4 + 2);
                    if (c < low)
                        idx_max = idx - 1;
                    else if (c > high)
                        idx_min = idx + 1;
                    else
                        goto range_match;
                }
                goto no_match;
            range_match:
                pc += 4 * n;
            }
            LRE_NEXT();
        case REOP_range32: op_REOP_range32:
        case REOP_range32_i: op_REOP_range32_i:
            {
                int n;
                uint32_t low, high, idx_min, idx_max, idx;

                n = get_u16(pc); /* n must be >= 1 */
                pc += 2;
                if (cptr >= cbuf_end)
                    goto no_match;
                GET_CHAR(c, cptr, cbuf_end, cbuf_type);
                if (opcode == REOP_range32_i) {
                    c = lre_canon_fast(c, s->is_unicode);
                }
                idx_min = 0;
                low = get_u32(pc + 0 * 8);
                if (c < low)
                    goto no_match;
                idx_max = n - 1;
                high = get_u32(pc + idx_max * 8 + 4);
                if (c > high)
                    goto no_match;
                while (idx_min <= idx_max) {
                    idx = (idx_min + idx_max) / 2;
                    low = get_u32(pc + idx * 8);
                    high = get_u32(pc + idx * 8 + 4);
                    if (c < low)
                        idx_max = idx - 1;
                    else if (c > high)
                        idx_min = idx + 1;
                    else
                        goto range32_match;
                }
                goto no_match;
            range32_match:
                pc += 8 * n;
            }
            LRE_NEXT();
        case REOP_prev: op_REOP_prev:
            /* go to the previous char */
            if (cptr == s->cbuf)
                goto no_match;
            PREV_CHAR(cptr, s->cbuf, cbuf_type);
            LRE_NEXT();
        default:
#ifdef DUMP_EXEC
            printf("unknown opcode pc=%ld\n", pc - 1 - pc_start);
#endif            
#ifdef TSN_RE_NO_TIMEOUT
            /* tsn: the compiler only emits opcodes handled above (and
               lre_make_filters checks every opcode); telling gcc so drops the
               range check in front of the jump table on every step */
            __builtin_unreachable();
#else
            abort();
#endif
        }
    }
#undef LRE_NEXT
}
