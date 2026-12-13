# Scouting only (tools/pi/cli-facts-check.sh HACK=1, same as tools/pi/m3b/cli.sh): stand-ins for the open tsn errors of pi's cli.ts
# owned by other workers, so that C is written. The caller restores the files (git checkout).
import re, sys

a, b = sys.argv[1], sys.argv[2]
s = open(a).read()
s = s.replace('ChatModelCatalog<typeof values, "cloudflare-workers-ai"> =\n\tflattenChatModelCatalog("cloudflare-workers-ai", values);', 'Record<string, never> = {};')
open(a, 'w').write(s)
s = open(b).read()
s = re.sub(r': bundled[A-Za-z]+,', ': {} as unknown,', s)
open(b, 'w').write(s)
