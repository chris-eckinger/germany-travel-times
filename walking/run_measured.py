# Runs a command and reports its wall time and peak memory: python3 run_measured.py <command> [arguments ...]
import resource, subprocess, sys, time
start = time.time()
status = subprocess.call(sys.argv[1:])
usage = resource.getrusage(resource.RUSAGE_CHILDREN)
print(f"measured: {time.time() - start:.0f} s wall, {usage.ru_utime + usage.ru_stime:.0f} s processor, peak memory {usage.ru_maxrss / 1e6:.2f} GB, exit status {status}", file=sys.stderr)
sys.exit(status)
