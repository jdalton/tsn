// process.memoryUsage / cpuUsage / resourceUsage / constrainedMemory / availableMemory / umask (lib/node/process.ts). Included by
// tsn2_node.h.
#include <sys/resource.h>
#include <sys/stat.h>
#ifdef __APPLE__
#include <mach/mach.h>
#endif
// resident bytes (libuv uv_resident_set_memory)
TSN2_FN double tsn2_rss_bytes(void) {
#ifdef __APPLE__
  struct mach_task_basic_info info;
  mach_msg_type_number_t cnt = MACH_TASK_BASIC_INFO_COUNT;
  if (task_info(mach_task_self(), MACH_TASK_BASIC_INFO, (task_info_t)&info, &cnt) == KERN_SUCCESS)
    return (double)info.resident_size;
  return 0;
#else
  FILE *f = fopen("/proc/self/statm", "r"); long size = 0, rss = 0;
  if (!f) return 0;
  if (fscanf(f, "%ld %ld", &size, &rss) != 2) rss = 0;
  fclose(f);
  return (double)rss * (double)sysconf(_SC_PAGESIZE);
#endif
}
// [rss, heapTotal, heapUsed]: the heap is the collector's (no V8 heap, nothing counted as external)
TSN2_FN TsnV __tsn2_memory_usage(void) {
  size_t open = tsn2_gc.hole_start && tsn2_gc.top > tsn2_gc.hole_start ? (size_t)(tsn2_gc.top - tsn2_gc.hole_start) : 0;
  size_t nspan = tsn2_gc.nlo && tsn2_gc.nhi > tsn2_gc.nlo ? (size_t)(tsn2_gc.nhi - tsn2_gc.nlo) : 0;
  TsnV a[3] = { tsn2_num(tsn2_rss_bytes()), tsn2_num((double)((size_t)(tsn2_gc.hi - tsn2_gc.lo) + nspan)), tsn2_num((double)(tsn2_gc.used + tsn2_gc.nursery_bytes + open)) };
  return tsn2_new_arr(3, a);
}
// getrusage(RUSAGE_SELF) in the order of process.resourceUsage()
TSN2_FN TsnV __tsn2_rusage(void) {
  struct rusage u; memset(&u, 0, sizeof u); getrusage(RUSAGE_SELF, &u);
#ifdef __APPLE__
  double maxrss = (double)(u.ru_maxrss / 1024);   // macOS reports bytes; Node's resourceUsage().maxRSS is KiB
#else
  double maxrss = (double)u.ru_maxrss;
#endif
  double v[16] = { (double)u.ru_utime.tv_sec * 1e6 + (double)u.ru_utime.tv_usec, (double)u.ru_stime.tv_sec * 1e6 + (double)u.ru_stime.tv_usec, maxrss,
    (double)u.ru_ixrss, (double)u.ru_idrss, (double)u.ru_isrss, (double)u.ru_minflt, (double)u.ru_majflt, (double)u.ru_nswap, (double)u.ru_inblock, (double)u.ru_oublock,
    (double)u.ru_msgsnd, (double)u.ru_msgrcv, (double)u.ru_nsignals, (double)u.ru_nvcsw, (double)u.ru_nivcsw };
  TsnV a[16]; for (int i = 0; i < 16; i++) a[i] = tsn2_num(v[i]);
  return tsn2_new_arr(16, a);
}
// libuv uv__read_uint64: the number in a file, 2^64 - 1 for "max", 0 when it cannot be read
TSN2_FN uint64_t tsn2_read_u64(const char *path) {
  char b[64]; FILE *f = fopen(path, "r"); uint64_t v = 0;
  if (!f) return 0;
  if (fgets(b, sizeof b, f)) v = strncmp(b, "max", 3) == 0 ? UINT64_MAX : strtoull(b, NULL, 10);
  fclose(f);
  return v;
}
// the process's cgroup (libuv uv__get_cgroup_constrained_memory): its memory limit, and the bytes it uses now
TSN2_FN uint64_t tsn2_cgroup_memory(uint64_t *current) {
  char buf[4096], path[4400]; size_t n = 0; FILE *f = fopen("/proc/self/cgroup", "r");
  *current = 0;
  if (!f) return 0;
  n = fread(buf, 1, sizeof buf - 1, f); fclose(f); buf[n] = 0;
  uint64_t high, max;
  char *p;
  if (strncmp(buf, "0::/", 4) == 0) {
    p = buf + 4; int len = (int)strcspn(p, "\n");
    snprintf(path, sizeof path, "/sys/fs/cgroup/%.*s/memory.max", len, p); max = tsn2_read_u64(path);
    snprintf(path, sizeof path, "/sys/fs/cgroup/%.*s/memory.high", len, p); high = tsn2_read_u64(path);
    snprintf(path, sizeof path, "/sys/fs/cgroup/%.*s/memory.current", len, p); *current = tsn2_read_u64(path);
  } else if ((p = strstr(buf, ":memory:/")) != NULL) {
    p += 9; int len = (int)strcspn(p, "\n");
    uint64_t none = (uint64_t)LONG_MAX & ~((uint64_t)sysconf(_SC_PAGESIZE) - 1);
    snprintf(path, sizeof path, "/sys/fs/cgroup/memory/%.*s/memory.soft_limit_in_bytes", len, p); high = tsn2_read_u64(path);
    snprintf(path, sizeof path, "/sys/fs/cgroup/memory/%.*s/memory.limit_in_bytes", len, p); max = tsn2_read_u64(path);
    snprintf(path, sizeof path, "/sys/fs/cgroup/memory/%.*s/memory.usage_in_bytes", len, p); *current = tsn2_read_u64(path);
    if (max == 0) {
      high = tsn2_read_u64("/sys/fs/cgroup/memory/memory.soft_limit_in_bytes");
      max = tsn2_read_u64("/sys/fs/cgroup/memory/memory.limit_in_bytes");
      *current = tsn2_read_u64("/sys/fs/cgroup/memory/memory.usage_in_bytes");
    }
    if (high == none) high = UINT64_MAX;
    if (max == none) max = UINT64_MAX;
  } else {
    return 0;
  }
  if (high == 0 || max == 0) return 0;
  return high < max ? high : max;
}
// a line of /proc/meminfo, in bytes
TSN2_FN uint64_t tsn2_meminfo(const char *what) {
  char b[128]; size_t n = strlen(what); unsigned long long kb = 0; FILE *f = fopen("/proc/meminfo", "r");
  if (!f) return 0;
  while (fgets(b, sizeof b, f)) if (strncmp(b, what, n) == 0 && sscanf(b + n, "%llu", &kb) == 1) break;
  fclose(f);
  return (uint64_t)kb * 1024;
}
TSN2_FN TsnV __tsn2_constrained_memory(void) {
#ifdef __APPLE__
  return tsn2_num(0);
#else
  uint64_t cur; return tsn2_num((double)tsn2_cgroup_memory(&cur));
#endif
}
TSN2_FN TsnV __tsn2_available_memory(void) {
#ifdef __APPLE__
  vm_size_t pg = 0; host_page_size(mach_host_self(), &pg);
  vm_statistics64_data_t vm; mach_msg_type_number_t cnt = HOST_VM_INFO64_COUNT;
  if (host_statistics64(mach_host_self(), HOST_VM_INFO64, (host_info64_t)&vm, &cnt) == KERN_SUCCESS)
    return tsn2_num((double)(((uint64_t)vm.free_count + (uint64_t)vm.inactive_count) * (uint64_t)pg));
  return tsn2_num(0);
#else
  uint64_t cur, lim = tsn2_cgroup_memory(&cur);
  if (lim == 0 || lim > tsn2_meminfo("MemTotal:")) return tsn2_num((double)tsn2_meminfo("MemAvailable:"));
  return tsn2_num(lim > cur ? (double)(lim - cur) : 0);
#endif
}
// process.umask(mask); undefined: only read
TSN2_FN TsnV __tsn2_umask(TsnV mask) {
  mode_t old;
  if (mask == TSN2_UNDEF) { old = umask(0); umask(old); }
  else old = umask((mode_t)tsn2_node_int(mask) & 0777);
  return tsn2_num((double)old);
}
