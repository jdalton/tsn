// Tests nested object spread merge: only the passed nested fields are overridden, the rest keep their defaults.
interface RetryPolicy {
  count: number;
  delay: number;
}

interface RetryPatch {
  count?: number;
  delay?: number;
}

interface EndpointConfig {
  url: string;
  timeout: number;
  retry: RetryPolicy;
  label: string;
}

interface EndpointOverrides {
  url?: string;
  timeout?: number;
  label?: string;
  retry?: RetryPatch;
}

const base: EndpointConfig = {
  url: "https://api.example.com",
  timeout: 1000,
  retry: { count: 3, delay: 100 },
  label: "default",
};

function mergeEndpoint(baseCfg: EndpointConfig, over: EndpointOverrides): EndpointConfig {
  const retryPatch: RetryPatch = over.retry !== undefined ? over.retry : {};
  const retry: RetryPolicy = {
    count: retryPatch.count !== undefined ? retryPatch.count : baseCfg.retry.count,
    delay: retryPatch.delay !== undefined ? retryPatch.delay : baseCfg.retry.delay,
  };
  return {
    url: over.url !== undefined ? over.url : baseCfg.url,
    timeout: over.timeout !== undefined ? over.timeout : baseCfg.timeout,
    retry: retry,
    label: over.label !== undefined ? over.label : baseCfg.label,
  };
}

const slow = mergeEndpoint(base, { timeout: 5000 });
const patient = mergeEndpoint(base, { retry: { count: 6 } });
const moved = mergeEndpoint(patient, { url: "https://api.example.org", retry: { delay: 250 } });

function describe(name: string, c: EndpointConfig): string {
  return name + " " + c.label + " " + c.url + " timeout " + c.timeout + " retry " + c.retry.count + "x" + c.retry.delay;
}

const configs: EndpointConfig[] = [base, slow, patient, moved];
for (const c of configs) console.log(describe("cfg", c));
console.log("baseKept " + (base.timeout === 1000 && base.retry.count === 3));
console.log("slowTimeout " + slow.timeout + " patientCount " + patient.retry.count);
console.log("movedDelay " + moved.retry.delay + " movedCount " + moved.retry.count + " label " + moved.label);
