# Writes engine_trial.c: today's engine with switches for the trials of this folder (all off = today's engine).
import sys
s=open(sys.argv[1]).read()
def put(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
put('typedef struct { int32_t leave, arrive; } Pair;','''typedef struct { int32_t leave, arrive; } Pair;
// trial 1, opening angle: a new connection counts only when it is better by more than theta/1024 of its own travel time
static int32_t theta = 0; static long long count_board, count_insert;
static inline int32_t slack(int32_t leave, int32_t arrive) { return theta ? (int32_t)(((long long)((arrive >> 7) - leave) * theta >> 10) * 128) : 0; }''')
put('if (state->newest.leave >= leave && state->newest.arrive <= arrive) return;       // beaten','count_insert++; if (state->newest.leave >= leave && state->newest.arrive <= arrive + slack(leave, arrive)) return;       // beaten')
put('if (state->boarding.leave >= ready && state->boarding.arrive <= arrive) return;\n','count_board++; if (state->boarding.leave >= ready && state->boarding.arrive <= arrive + slack(ready, arrive)) return;\n')
# trial 2, chosen hours: leaving the place outside of them counts as leaving at the end of the chosen hour before (exact for the chosen hours)
put('static int32_t scan_direction = DIRECTION_TO_PLACE;','static int32_t scan_direction = DIRECTION_TO_PLACE; static int32_t hours_chosen = 0, leave_as[25];')
put('if (reversed && walked < -DAY_SECONDS) walked = -DAY_SECONDS;','''if (reversed && walked < -DAY_SECONDS) walked = -DAY_SECONDS;
                    if (reversed && hours_chosen) { const int32_t left = -walked, as = left < 0 ? -1 : leave_as[left / 3600]; walked = as < 0 ? NEVER : left < as ? walked : -as; }''')
# trial 3, nothing better possible: a trip that already carries the latest leaving of all needs no look at the station where one gets off
put('static int32_t scan_direction = DIRECTION_TO_PLACE;','static int32_t scan_direction = DIRECTION_TO_PLACE; static int32_t skip_settled = 0;')
put('            if (may_alight) {\n                if (walk_marks','            if (may_alight && !(reversed && skip_settled && best <= -DAY_SECONDS)) {\n                if (walk_marks')
open(sys.argv[2],'w').write(s)
